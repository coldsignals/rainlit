package app.rainlit;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.ComponentCallbacks2;
import android.content.res.Configuration;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.media.AudioAttributes;
import android.media.AudioPlaybackConfiguration;
import android.media.AudioRecordingConfiguration;
import android.media.MediaRecorder;
import android.speech.tts.TextToSpeech;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import java.util.List;
import androidx.appcompat.app.AlertDialog;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import static org.unifiedpush.android.connector.ConstantsKt.INSTANCE_DEFAULT;

import org.unifiedpush.android.connector.UnifiedPush;

/**
 * What the Rainlit page can ask of the Android app (public/app.js looks for it as
 * Capacitor's "Rainlit" plugin): keep a call alive in the background, show notifications
 * while you're not looking at the app, and set up push for when it's closed.
 */
@CapacitorPlugin(name = "Rainlit")
public class RainlitPlugin extends Plugin {

    static volatile boolean appVisible = false;
    private static RainlitPlugin current;

    @Override
    public void load() {
        current = this;
        Notifications.createChannels(getContext());
        getContext().registerComponentCallbacks(memoryWatch);
    }

    // Android saying it's short of memory (and how short), passed on to the page: for the call
    // debug log, to see whether it warned before it closed the app.
    private final ComponentCallbacks2 memoryWatch = new ComponentCallbacks2() {
        @Override
        public void onTrimMemory(int level) {
            JSObject data = new JSObject();
            data.put("level", level);
            notifyListeners("memory", data);
        }

        @Override
        public void onLowMemory() {
            onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_COMPLETE);
        }

        @Override
        public void onConfigurationChanged(Configuration config) {}
    };

    @Override
    protected void handleOnResume() {
        appVisible = true;
        Notifications.clearAll(getContext());
        tellVisibility(true);
    }

    @Override
    protected void handleOnPause() {
        appVisible = false;
        tellVisibility(false);
    }

    // The page keeps quiet in the background (the phone's notifications make the sounds then).
    private void tellVisibility(boolean visible) {
        JSObject data = new JSObject();
        data.put("visible", visible);
        notifyListeners("visibility", data);
    }

    // ----- Calls -----

    @PluginMethod
    public void callStarted(PluginCall call) {
        String name = call.getString("name", "");
        if (CallService.running) {
            CallService.update(getContext(), name); // (the page started over and joined again)
        } else {
            Intent intent = new Intent(getContext(), CallService.class).putExtra(CallService.EXTRA_NAME, name);
            try {
                ContextCompat.startForegroundService(getContext(), intent);
            } catch (RuntimeException e) {
                // Android refused (for example the app wasn't on screen); the call still works while it is.
            }
        }
        AudioRoute.start(getContext(), call.getBoolean("echo", true), () -> notifyListeners("audioroutes", routes()));
        keepPageAwake(true);
        if (call.getBoolean("duck", true)) Ducking.start(getContext());
        onPhone = false;
        handler.removeCallbacks(watchPhone);
        handler.post(watchPhone);
        call.resolve(routes());
    }

    // Another call during a Rainlit call: the page puts the Rainlit call on hold, so the person on
    // it doesn't hear your friend (and your friend doesn't hear them). An ordinary phone call,
    // Android's audio mode says; a call in another app (WhatsApp, Messenger, Telegram...) it
    // doesn't, so: that app recording for a call of its own beside Rainlit's mic (or Rainlit's
    // mic silenced for it), or, while it has the sound for a while (Ducking), playing a call's
    // voice (a playback for voice communication that wasn't there before: Rainlit's own doesn't
    // count). Taking the sound alone isn't a call: a TikTok video does that too, and put someone
    // on hold with no call at all. No extra permission needed. (Another app's, seen two seconds
    // running: not a moment's overlap as Rainlit's mic is opened again.) Says which: "phone", or
    // "app-call" (two recordings for calls) or "app-voice" (another app playing a call's voice).
    // Rainlit's mic silenced for another app's recording, with neither of those, isn't a call (a
    // TikTok or YouTube opening the mic for a moment does that: 2026-11-26): it's said apart
    // ("micbusy"), and the call carries on.
    private final Handler handler = AudioRoute.background(); // (off the main thread: see AudioRoute)
    private boolean onPhone = false;
    private int otherSeen = 0;
    private boolean micBusy = false;
    private int busySeen = 0;
    private int voiceOutBefore = 0; // (call-voice playbacks while nobody else had the sound: Rainlit's own)
    private final Runnable watchPhone = new Runnable() {
        @Override
        public void run() {
            AudioManager am = getContext().getSystemService(AudioManager.class);
            int mode = am.getMode();
            boolean phone = mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_CALL_SCREENING;
            boolean held = Ducking.heldElsewhere();
            int voiceOut = voiceOut(am);
            if (!held) voiceOutBefore = voiceOut;
            String rec = otherAppRecording(am);
            // (Not Rainlit's own reading of a /tts message: the speech engine is another app, takes the
            // sound while it speaks, and what it plays is a call's voice. 2026-12-26: Siren, on hold for
            // every message read to her.)
            boolean reading = false;
            try {
                TextToSpeech t = tts;
                reading = t != null && ttsReady && t.isSpeaking();
            } catch (RuntimeException e) {}
            boolean voice = held && !reading && voiceOut > voiceOutBefore;
            boolean other = "call".equals(rec) || voice;
            otherSeen = other ? otherSeen + 1 : 0;
            boolean now = phone || otherSeen >= 2;
            if (now != onPhone) {
                onPhone = now;
                JSObject data = new JSObject();
                data.put("on", now);
                if (now) data.put("why", phone ? "phone" : "call".equals(rec) ? "app-call" : "app-voice");
                notifyListeners("phonecall", data);
            }
            // (Its mic silenced for another app's recording, and no call: just that.)
            busySeen = !now && "silenced".equals(rec) ? busySeen + 1 : 0;
            boolean busy = busySeen >= 2;
            if (busy != micBusy) {
                micBusy = busy;
                JSObject data = new JSObject();
                data.put("on", busy);
                notifyListeners("micbusy", data);
            }
            handler.postDelayed(this, 1000);
        }
    };

    // How many playbacks for a call's voice are going (Rainlit's own among them).
    private static int voiceOut(AudioManager am) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return 0;
        try {
            int n = 0;
            for (AudioPlaybackConfiguration c : am.getActivePlaybackConfigurations()) {
                if (c.getAudioAttributes().getUsage() == AudioAttributes.USAGE_VOICE_COMMUNICATION) n++;
            }
            return n;
        } catch (RuntimeException e) {
            return 0;
        }
    }

    // Another app recording: for a call ("call": two recordings for calls at once, Rainlit's and
    // theirs), or not, with Rainlit's own mic silenced for it ("silenced": Android gives the mic to
    // the app in front); or nothing (null).
    private static String otherAppRecording(AudioManager am) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null;
        try {
            List<AudioRecordingConfiguration> list = am.getActiveRecordingConfigurations();
            int calls = 0;
            boolean silenced = false;
            for (AudioRecordingConfiguration c : list) {
                if (c.isClientSilenced() && list.size() > 1) silenced = true;
                if (c.getClientAudioSource() == MediaRecorder.AudioSource.VOICE_COMMUNICATION) calls++;
            }
            return calls >= 2 ? "call" : silenced ? "silenced" : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    // Android lets an app's web page be frozen or stopped once it's off screen, and some phones
    // do that even during a call, which breaks it. During a call, the page keeps full priority,
    // and its engine keeps thinking it's on screen, so it doesn't freeze it (see RainlitWebView).
    private void keepPageAwake(boolean awake) {
        if (getBridge() == null) return;
        getBridge().executeOnMainThread(() -> {
            android.webkit.WebView view = getBridge().getWebView();
            if (view == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                view.setRendererPriorityPolicy(android.webkit.WebView.RENDERER_PRIORITY_IMPORTANT, !awake);
            }
            if (view instanceof RainlitWebView) ((RainlitWebView) view).setStayAwake(awake);
        });
    }

    @PluginMethod
    public void callEnded(PluginCall call) {
        getContext().stopService(new Intent(getContext(), CallService.class));
        handler.removeCallbacks(watchPhone);
        onPhone = false;
        Ducking.stop(getContext());
        AudioRoute.stop(getContext());
        keepPageAwake(false);
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        handler.removeCallbacks(watchPhone); // (this page is gone; a new one takes over)
        if (tts != null) {
            tts.shutdown();
            tts = null;
            ttsReady = false;
            ttsTried = false;
        }
        ttsWaiting.clear();
        for (PluginCall c : ttsChecks.values()) c.resolve(new JSObject());
        ttsChecks.clear();
        getContext().unregisterComponentCallbacks(memoryWatch);
    }

    /** Other apps' sound turned down during the call, or not (a setting). */
    @PluginMethod
    public void setDucking(PluginCall call) {
        if (call.getBoolean("on", true)) Ducking.start(getContext());
        else Ducking.stop(getContext());
        call.resolve();
    }

    /** Whether other apps are turned down right now (shown in Settings, during a call). */
    @PluginMethod
    public void duckStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("state", Ducking.state());
        call.resolve(result);
    }

    /**
     * Which version of the app this is (shown in Settings), and whether Google Play installed it:
     * then Play keeps it up to date, and the page doesn't offer newer versions itself (Play's
     * rules don't allow an app from Play to update itself any other way).
     */
    @PluginMethod
    public void appInfo(PluginCall call) {
        JSObject result = new JSObject();
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            result.put("version", info.versionName);
        } catch (PackageManager.NameNotFoundException ignored) {}
        result.put("store", "com.android.vending".equals(installer(getContext())) ? "play" : "");
        call.resolve(result);
    }

    /** Which app installed this one (the Play Store, a browser, Obtainium...), or null. */
    @SuppressWarnings("deprecation")
    private static String installer(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                return pm.getInstallSourceInfo(context.getPackageName()).getInstallingPackageName();
            }
            return pm.getInstallerPackageName(context.getPackageName());
        } catch (Exception e) {
            return null;
        }
    }

    // ----- Another Rainlit server -----

    @PluginMethod
    public void getServer(PluginCall call) {
        String picked = ServerChoice.picked(getContext());
        JSObject result = new JSObject();
        result.put("url", picked != null ? picked : ServerChoice.DEFAULT);
        result.put("custom", picked != null);
        call.resolve(result);
    }

    // Switching to a server that isn't rainlit.app is yours to say, in a box of Android's own that
    // the page can't press: when the page checks the server just before switching ({ confirm:
    // true }, so nothing's undone yet if you say no), or else when it asks to switch. (Said yes to
    // just now, for that server, it isn't asked twice.)
    private volatile String confirmedUrl = null;
    private volatile long confirmedAt = 0;

    private static String here(Context context) {
        String picked = ServerChoice.picked(context);
        return Uri.parse(picked != null ? picked : ServerChoice.DEFAULT).getAuthority();
    }

    private void confirmSwitch(PluginCall call, String to, Runnable yes) {
        Activity activity = getActivity();
        String stay = "Staying on " + here(getContext()) + ".";
        if (activity == null) {
            call.reject(stay);
            return;
        }
        activity.runOnUiThread(() -> {
            final boolean[] done = { false };
            new AlertDialog.Builder(activity)
                .setTitle("Switch Rainlit to " + Uri.parse(to).getAuthority() + "?")
                .setMessage("Rainlit starts again on that server, instead of " + here(getContext())
                    + ". Only switch to a server you trust. You can come back to rainlit.app from Settings, or its sign-in screen.")
                .setPositiveButton("Switch", (d, w) -> {
                    if (done[0]) return;
                    done[0] = true;
                    confirmedUrl = to;
                    confirmedAt = System.currentTimeMillis();
                    yes.run();
                })
                .setNegativeButton("Cancel", (d, w) -> {
                    if (done[0]) return;
                    done[0] = true;
                    call.reject(stay);
                })
                .setOnCancelListener((d) -> {
                    if (done[0]) return;
                    done[0] = true;
                    call.reject(stay);
                })
                .show();
        });
    }

    /**
     * Is there a Rainlit server at this address? Resolves with { url, name }. With { confirm: true }
     * (the page's about to switch to it), it's yours to say first, if it isn't rainlit.app.
     */
    @PluginMethod
    public void checkServer(PluginCall call) {
        String url = ServerChoice.clean(call.getString("url"));
        if (url == null) {
            call.reject("That doesn't look like a web address. Rainlit servers use https://.");
            return;
        }
        boolean confirm = Boolean.TRUE.equals(call.getBoolean("confirm", false));
        new Thread(() -> {
            try {
                JSObject found = JSObject.fromJSONObject(ServerChoice.check(url));
                String to = found.getString("url");
                String current = ServerChoice.picked(getContext());
                boolean same = to.equals(current != null ? current : ServerChoice.DEFAULT);
                if (!confirm || same || ServerChoice.isDefault(to)) call.resolve(found);
                else confirmSwitch(call, to, () -> call.resolve(found));
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        }).start();
    }

    /** Checks the server, remembers it, and starts the app again on it. */
    @PluginMethod
    public void setServer(PluginCall call) {
        String url = ServerChoice.clean(call.getString("url"));
        if (url == null) {
            call.reject("That doesn't look like a web address. Rainlit servers use https://.");
            return;
        }
        new Thread(() -> {
            try {
                JSObject found = JSObject.fromJSONObject(ServerChoice.check(url));
                String to = found.getString("url");
                Runnable go = () -> {
                    confirmedUrl = null;
                    ServerChoice.pick(getContext(), to);
                    call.resolve(found);
                    startOver();
                };
                boolean justSaidYes = to.equals(confirmedUrl) && System.currentTimeMillis() - confirmedAt < 120_000;
                if (ServerChoice.isDefault(to) || justSaidYes) go.run();
                else confirmSwitch(call, to, go);
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void resetServer(PluginCall call) {
        ServerChoice.pick(getContext(), null);
        call.resolve();
        startOver();
    }

    // The "can't reach it" page's way back to rainlit.app: a rainlit://use-rainlit-app link (that
    // page is the app's own, and can't call into the app the way Rainlit's pages can).
    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if ("rainlit".equals(url.getScheme()) && "use-rainlit-app".equals(url.getHost())) {
            ServerChoice.pick(getContext(), null);
            startOver();
            return true;
        }
        return null;
    }

    private void startOver() {
        Activity activity = getActivity();
        if (activity != null) activity.runOnUiThread(activity::recreate);
    }

    // ----- Starting over -----

    private static SharedPreferences restarts(Context context) {
        return context.getSharedPreferences("rainlit.restarts", Context.MODE_PRIVATE);
    }

    /** The page's engine stopped and the app's screen is starting over (see MainActivity). */
    static void recordRestart(Context context, String why) {
        SharedPreferences p = restarts(context);
        long now = System.currentTimeMillis();
        StringBuilder recent = new StringBuilder(String.valueOf(now));
        for (String t : p.getString("times", "").split(",")) {
            try {
                if (now - Long.parseLong(t) < 30 * 60_000L) recent.append(',').append(t);
            } catch (NumberFormatException ignored) {}
        }
        p.edit().putString("times", recent.toString()).putString("why", why).putLong("at", now).apply();
    }

    /**
     * For a page that's just loaded: is a call going (so it should join again), did the app's
     * screen just start over (and why), and did Android close the whole app recently.
     */
    @PluginMethod
    public void callStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("inCall", CallService.running);
        SharedPreferences p = restarts(getContext());
        long now = System.currentTimeMillis();
        if (p.contains("why") && now - p.getLong("at", 0) < 10 * 60_000L) result.put("restarted", p.getString("why", ""));
        int recent = 0;
        for (String t : p.getString("times", "").split(",")) {
            try {
                if (now - Long.parseLong(t) < 30 * 60_000L) recent++;
            } catch (NumberFormatException ignored) {}
        }
        result.put("restarts", recent);
        p.edit().remove("why").apply();
        // Android keeps a note of how the app last ended. Anything but a normal close in the
        // last few hours (and not reported before) is passed on.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try {
                ActivityManager am = getContext().getSystemService(ActivityManager.class);
                java.util.List<ApplicationExitInfo> exits = am.getHistoricalProcessExitReasons(getContext().getPackageName(), 0, 1);
                if (!exits.isEmpty()) {
                    ApplicationExitInfo e = exits.get(0);
                    int r = e.getReason();
                    boolean abnormal = r == ApplicationExitInfo.REASON_SIGNALED || r == ApplicationExitInfo.REASON_LOW_MEMORY
                        || r == ApplicationExitInfo.REASON_CRASH || r == ApplicationExitInfo.REASON_CRASH_NATIVE
                        || r == ApplicationExitInfo.REASON_ANR || r == ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE
                        || r == ApplicationExitInfo.REASON_OTHER || r == 14 /* REASON_FREEZER */;
                    if (abnormal && now - e.getTimestamp() < 3 * 3600_000L && e.getTimestamp() > p.getLong("exitSeen", 0)) {
                        p.edit().putLong("exitSeen", e.getTimestamp()).apply();
                        JSObject exit = new JSObject();
                        exit.put("reason", r);
                        exit.put("text", e.getDescription() != null ? e.getDescription() : "");
                        exit.put("at", e.getTimestamp());
                        // How much memory it was using (kB), and how important Android thought it
                        // was then (100: on screen; 125: in the background with a call going).
                        exit.put("pss", e.getPss());
                        exit.put("rss", e.getRss());
                        exit.put("importance", e.getImportance());
                        result.put("lastExit", exit);
                    }
                }
            } catch (RuntimeException ignored) {}
        }
        call.resolve(result);
    }

    // ----- Speaker, earpiece or headset -----

    private JSObject routes() {
        JSObject result = new JSObject();
        result.put("current", AudioRoute.current(getContext()));
        result.put("available", new JSArray(AudioRoute.available(getContext())));
        result.put("phoneCancelsEcho", AudioRoute.phoneCancelsEcho());
        return result;
    }

    @PluginMethod
    public void audioRoutes(PluginCall call) {
        call.resolve(routes());
    }

    @PluginMethod
    public void setAudioRoute(PluginCall call) {
        String route = call.getString("route", "speaker");
        boolean ok = AudioRoute.set(getContext(), route);
        JSObject result = routes();
        // (Android takes a moment to say it's switched: taken, it's where it's going.)
        if (ok) result.put("current", route);
        result.put("ok", ok);
        call.resolve(result);
    }

    // ----- Saving and opening files -----

    /** Download a file from a chat (or a GIF) to Downloads/Rainlit. */
    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://") && !url.startsWith("http://")) {
            call.reject("Can't download that");
            return;
        }
        Saving.download(getContext(), url, call.getString("name", ""), call.getString("type", ""));
        call.resolve();
    }

    /** Save a file the page already holds (sent straight through a call), given as base64. */
    @PluginMethod
    public void saveData(PluginCall call) {
        try {
            byte[] data = android.util.Base64.decode(call.getString("data", ""), android.util.Base64.DEFAULT);
            Saving.saveBytes(getContext(), data, call.getString("name", ""), call.getString("type", ""));
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't save it");
        }
    }

    /** Open a web address in the phone's browser. */
    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://") && !url.startsWith("http://")) {
            call.reject("Can't open that");
            return;
        }
        Intent view = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(view);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("No browser found");
        }
    }

    // ----- /tts: a message read aloud (app.js speak) -----
    // Android's own voice (the page's speech synthesis doesn't work in a WebView). Made the first
    // time, then kept; during a call it goes out as the call's voice does (the same route: a car's
    // Bluetooth, say), otherwise as media. (The phone's engine is seen through the manifest's
    // <queries>: without it, Android 11 on hid it on some phones.) One that wouldn't start is tried
    // again the next time, rather than never. Settings' Test asks how it went (check): said (it
    // started), or not, and why: no engine to start, or it wouldn't say it, or nothing heard back.
    // All of it on the main thread (its answers come on others).

    private TextToSpeech tts = null;
    private boolean ttsReady = false;
    private boolean ttsTried = false; // (its engine's answered: started, or not)
    private final java.util.ArrayDeque<String[]> ttsWaiting = new java.util.ArrayDeque<>(); // ({ text, id }, till it's started)
    private final java.util.HashMap<String, PluginCall> ttsChecks = new java.util.HashMap<>(); // (utterance id: Test's call, answered)
    private final Handler ttsMain = new Handler(android.os.Looper.getMainLooper());

    private float ttsVolume = 1f;

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        Float v = call.getFloat("volume");
        if (v != null) ttsVolume = Math.max(0.1f, Math.min(1f, v));
        boolean check = Boolean.TRUE.equals(call.getBoolean("check", false));
        if (text.isEmpty() || !check) call.resolve();
        if (text.isEmpty()) return;
        ttsMain.post(() -> {
            String id = "rainlit-" + System.nanoTime();
            if (check) {
                ttsChecks.put(id, call);
                ttsMain.postDelayed(() -> ttsAnswer(id, false, "timeout"), 8000); // (nothing heard back)
            }
            if (tts != null && ttsReady) {
                say(text, id);
            } else {
                ttsWaiting.add(new String[] { text, id });
                ttsStart();
            }
        });
    }

    // (The phone's engine, started if it isn't, or again if it wouldn't start last time. Its answer
    // is taken on the main thread, after it's kept: it can come at once, before it's been made.)
    private void ttsStart() {
        if (tts != null && ttsTried && !ttsReady) {
            try { tts.shutdown(); } catch (Exception e) {}
            tts = null;
        }
        if (tts != null) return;
        ttsTried = false;
        ttsReady = false;
        final TextToSpeech[] made = new TextToSpeech[1];
        made[0] = new TextToSpeech(getContext().getApplicationContext(), (status) -> ttsMain.post(() -> ttsStarted(made[0], status)));
        tts = made[0];
    }

    private void ttsStarted(TextToSpeech which, int status) {
        if (which == null || which != tts) return; // (one since let go)
        ttsTried = true;
        ttsReady = status == TextToSpeech.SUCCESS;
        if (!ttsReady) {
            while (!ttsWaiting.isEmpty()) ttsAnswer(ttsWaiting.poll()[1], false, "engine");
            return;
        }
        tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
            @Override public void onStart(String id) { ttsMain.post(() -> ttsAnswer(id, true, null)); }
            @Override public void onDone(String id) {}
            @Override public void onError(String id) { ttsMain.post(() -> ttsAnswer(id, false, "error")); }
            @Override public void onError(String id, int code) { ttsMain.post(() -> ttsAnswer(id, false, "error " + code)); }
            @Override public void onStop(String id, boolean interrupted) { ttsMain.post(() -> ttsAnswer(id, null, null)); }
        });
        while (!ttsWaiting.isEmpty()) {
            String[] w = ttsWaiting.poll();
            say(w[0], w[1]);
        }
    }

    // (Test's answer, if it's waiting for one: said (true), or not (false) and why, or stopped
    // first (null: no telling). With the engine asked, for its diagnostics.)
    private void ttsAnswer(String id, Boolean ok, String why) {
        PluginCall call = ttsChecks.remove(id);
        if (call == null) return;
        JSObject r = new JSObject();
        if (ok != null) r.put("ok", ok.booleanValue());
        if (why != null) r.put("why", why);
        try {
            if (tts != null && ttsReady) r.put("engine", tts.getDefaultEngine());
        } catch (Exception e) {}
        call.resolve(r);
    }

    private void say(String text, String id) {
        boolean inCall = CallService.running;
        tts.setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(inCall ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build());
        android.os.Bundle params = new android.os.Bundle();
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, ttsVolume);
        if (tts.speak(text, TextToSpeech.QUEUE_ADD, params, id) != TextToSpeech.SUCCESS) ttsAnswer(id, false, "speak");
    }

    // (Whether a /tts message is read aloud with the app in the background or closed, and how
    // loud: Speaker.java keeps it, for when a push note comes.)
    @PluginMethod
    public void setTtsAway(PluginCall call) {
        Float v = call.getFloat("volume");
        Speaker.keep(getContext(), Boolean.TRUE.equals(call.getBoolean("on", false)), v != null ? v : 1f);
        call.resolve();
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        ttsMain.post(() -> {
            for (String[] w : ttsWaiting) ttsAnswer(w[1], null, null);
            ttsWaiting.clear();
            if (tts != null && ttsReady) tts.stop();
        });
        call.resolve();
    }

    // (The phone's text-to-speech settings: its engine, and its voice's data, to see to. Settings'
    // Test offers it when nothing was said.)
    @PluginMethod
    public void openTtsSettings(PluginCall call) {
        for (String action : new String[] { "com.android.settings.TTS_SETTINGS", android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS, android.provider.Settings.ACTION_SETTINGS }) {
            try {
                getContext().startActivity(new Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                call.resolve();
                return;
            } catch (Exception e) {
                // (not on this phone: the next)
            }
        }
        call.reject("Couldn't open the phone's settings");
    }

    // ----- Notifications while the app is running -----

    @PluginMethod
    public void notify(PluginCall call) {
        JSObject result = new JSObject();
        boolean allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        boolean show = !appVisible && allowed;
        if (show) {
            Notifications.showInApp(getContext(), call.getString("title", "Rainlit"), call.getString("body", ""),
                Boolean.TRUE.equals(call.getBoolean("call", false)), Boolean.TRUE.equals(call.getBoolean("sound", false)));
        }
        result.put("shown", show);
        call.resolve(result);
    }

    /** Stop the ringing notification (the call was answered, declined or given up on). */
    @PluginMethod
    public void clearRing(PluginCall call) {
        Notifications.clearInAppRing(getContext());
        call.resolve();
    }

    // ----- Push, for when the app is closed (UnifiedPush) -----

    /** Which push apps are installed, which one Rainlit uses, and its current address. */
    @PluginMethod
    public void pushStatus(PluginCall call) {
        call.resolve(status(getContext()));
    }

    /** Start using the phone's push app (asks which one if there are several). */
    @PluginMethod
    public void pushEnable(PluginCall call) {
        String vapid = call.getString("vapid");
        Activity activity = getActivity();
        if (activity == null || vapid == null) {
            call.reject("Not ready");
            return;
        }
        UnifiedPush.tryUseCurrentOrDefaultDistributor(activity, (found) -> {
            boolean ok = Boolean.TRUE.equals(found);
            if (ok) {
                try {
                    UnifiedPush.register(getContext(), INSTANCE_DEFAULT, "Rainlit", vapid);
                } catch (RuntimeException e) {
                    ok = false; // for example, the server's key wasn't in the expected form
                }
            }
            JSObject result = new JSObject();
            result.put("ok", ok);
            call.resolve(result);
            return kotlin.Unit.INSTANCE;
        });
    }

    @PluginMethod
    public void pushDisable(PluginCall call) {
        UnifiedPush.unregister(getContext(), INSTANCE_DEFAULT);
        PushServiceImpl.forget(getContext());
        call.resolve();
    }

    static void pushChanged() {
        RainlitPlugin plugin = current;
        if (plugin != null) plugin.notifyListeners("push", status(plugin.getContext()));
    }

    private static JSObject status(Context context) {
        JSObject result = new JSObject();
        JSArray apps = new JSArray();
        PackageManager pm = context.getPackageManager();
        for (String pkg : UnifiedPush.getDistributors(context)) {
            if (pkg.equals(context.getPackageName())) continue;
            JSObject app = new JSObject();
            app.put("id", pkg);
            try {
                ApplicationInfo info = pm.getApplicationInfo(pkg, 0);
                app.put("name", pm.getApplicationLabel(info).toString());
            } catch (PackageManager.NameNotFoundException e) {
                app.put("name", pkg);
            }
            apps.put(app);
        }
        result.put("apps", apps);
        String using = UnifiedPush.getAckDistributor(context);
        result.put("using", using);
        String[] endpoint = PushServiceImpl.endpoint(context);
        if (endpoint != null && using != null) {
            JSObject e = new JSObject();
            e.put("url", endpoint[0]);
            e.put("p256dh", endpoint[1]);
            e.put("auth", endpoint[2]);
            result.put("endpoint", e);
        }
        return result;
    }
}

package net.cozic.joplin.versioninfo;

import android.content.pm.PackageInfo;
import android.os.Build;
import android.webkit.WebView;
import android.app.Activity;
import android.view.View;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import net.cozic.joplin.MainActivity;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;

import androidx.annotation.NonNull;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.uimanager.ViewManager;
import com.facebook.react.bridge.ReactMethod;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class SystemVersionInformationPackage implements ReactPackage {

	@NonNull
	@Override
	public List<NativeModule> createNativeModules(@NonNull ReactApplicationContext reactContext) {
		return Collections.singletonList(new SystemVersionInformationModule(reactContext));
	}

	@NonNull
	@Override
	public List<ViewManager> createViewManagers(@NonNull ReactApplicationContext reactContext) {
		return Collections.emptyList();
	}

	public static class SystemVersionInformationModule extends ReactContextBaseJavaModule {
		public SystemVersionInformationModule(@NonNull ReactApplicationContext context) {
			super(context);
		}

		@ReactMethod
		public void setImeOverlapCompensation(boolean enabled) {
			Activity activity = getReactApplicationContext().getCurrentActivity();
			if (activity instanceof MainActivity) {
				activity.runOnUiThread(() -> ((MainActivity) activity).setImeOverlapCompensation(enabled));
			}
		}

		@ReactMethod
		public void dismissNoteKeyboard() {
			Activity activity = getReactApplicationContext().getCurrentActivity();
			if (!(activity instanceof MainActivity)) return;
			activity.runOnUiThread(() -> {
				View focused = activity.getCurrentFocus();
				if (focused instanceof WebView || (focused != null && focused.onCheckIsTextEditor())) {
					focused.clearFocus();
				}
				WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView())
					.hide(WindowInsetsCompat.Type.ime());
			});
		}

		@Override
		public Map<String, Object> getConstants() {
			final Map<String, Object> result = new HashMap<String, Object>();
			if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
				PackageInfo webViewPackage = WebView.getCurrentWebViewPackage();

				if (webViewPackage != null) {
					result.put("webViewVersion", webViewPackage.versionName);
					result.put("webViewPackage", webViewPackage.packageName);
				}
			}
			return result;
		}

		@NonNull
		@Override
		public String getName() {
			return "SystemVersionInformationModule";
		}
	}
}
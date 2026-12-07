# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Jugalbandhi custom Capacitor plugins (called from JavaScript by name)
-keep class com.jugalbandhi.audiopack.** { *; }
-keep class com.jugalbandhi.crashreport.** { *; }
-keep class com.jugalbandhi.mediacontrols.** { *; }

# Capacitor plugin annotations and JS-callable methods
-keepattributes *Annotation*
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod public *;
    @android.webkit.JavascriptInterface public *;
}

# Readable stack traces for the crash reporter
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

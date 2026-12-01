# Printelyx release ProGuard rules.
# Hermes/RN keep rules are shipped with the React Native Gradle plugin.

# Keep generated JS entry points.
-keep class com.printelyx.mobile.** { *; }

# react-native-vector-icons: keep font resources.
-keep class com.oblador.vectoricons.** { *; }

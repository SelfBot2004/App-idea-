set -eu
SDK=${ANDROID_HOME:?}
if [ ! -f "$SDK/platforms/android-35/android.jar" ] || [ ! -x "$SDK/build-tools/35.0.0/d8" ]; then
  "$SDK/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0"
fi
export PATH="$SDK/build-tools/35.0.0:$PATH"
JAR="$SDK/platforms/android-35/android.jar"
mkdir -p out/classes
aapt2 compile --dir res -o out/res.zip
aapt2 link -I "$JAR" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
javac --release 8 -classpath "$JAR" -d out/classes Hub.java
d8 --lib "$JAR" --min-api 26 --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
zipalign -f 4 out/base.apk out/aligned.apk
if [ ! -f out/debug.jks ]; then
  keytool -genkeypair -keystore out/debug.jks -storepass android -keypass android -alias test -keyalg RSA -validity 10000 -dname CN=Nightshift
fi
apksigner sign --ks out/debug.jks --ks-pass pass:android --out out/Nightshift.apk out/aligned.apk
apksigner verify out/Nightshift.apk

set -eu
SDK=${ANDROID_HOME:?}
PLATFORM=${NIGHTSHIFT_PLATFORM:-35}
BUILD_TOOLS=${NIGHTSHIFT_BUILD_TOOLS:-35.0.0}
if [ ! -f "$SDK/platforms/android-${PLATFORM}/android.jar" ] || [ ! -x "$SDK/build-tools/${BUILD_TOOLS}/d8" ]; then
  "$SDK/cmdline-tools/latest/bin/sdkmanager" "platforms;android-${PLATFORM}" "build-tools;${BUILD_TOOLS}"
fi
export PATH="$SDK/build-tools/${BUILD_TOOLS}:$PATH"
JAR="$SDK/platforms/android-${PLATFORM}/android.jar"
mkdir -p out/classes
# Always rebuild class files, never include stale compiled code.
find out/classes -name '*.class' -delete
aapt2 compile --dir res -o out/res.zip
aapt2 link -I "$JAR" --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
javac --release 8 -classpath "$JAR" -d out/classes Hub.java RomSpriteRecipes.java DocumentAccessProbe.java PacMan2SpriteRecipe.java DkSpriteRecipe.java
d8 --lib "$JAR" --min-api 26 --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
zipalign -f 4 out/base.apk out/aligned.apk
KEYSTORE=${NIGHTSHIFT_KEYSTORE:-out/debug.jks}
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias test -keyalg RSA -validity 10000 -dname CN=Nightshift
fi
apksigner sign --ks "$KEYSTORE" --ks-pass pass:android --out out/Nightshift.apk out/aligned.apk
apksigner verify out/Nightshift.apk

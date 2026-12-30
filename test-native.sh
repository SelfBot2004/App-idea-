#!/bin/sh
set -eu
SDK=${ANDROID_HOME:?}
PLATFORM=${NIGHTSHIFT_PLATFORM:-35}
JAR="$SDK/platforms/android-${PLATFORM}/android.jar"
test -f "$JAR"
test -d out/classes
mkdir -p out/test-classes
javac --release 8 -classpath "$JAR:out/classes" -d out/test-classes tests/NesVisualTest.java tests/RomHeaderTest.java tests/CuratedHeaderTest.java tests/RomSpriteRecipesTest.java tests/DocumentAccessProbeTest.java
java -cp "$JAR:out/classes:out/test-classes" uk.nightshift.arcade.NesVisualTest
java -cp "$JAR:out/classes:out/test-classes" uk.nightshift.arcade.RomHeaderTest

java -cp "$JAR:out/classes:out/test-classes" uk.nightshift.arcade.CuratedHeaderTest
java -cp "$JAR:out/classes:out/test-classes" uk.nightshift.arcade.RomSpriteRecipesTest
java -cp "$JAR:out/classes:out/test-classes" uk.nightshift.arcade.DocumentAccessProbeTest

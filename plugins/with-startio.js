const { withAndroidManifest, withAppBuildGradle, withMainApplication, withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

const APP_ID = "211899723";
const PACKAGE = "com.mashwarak.startio";

module.exports = function withStartIo(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (app) {
      app.$ = { ...(app.$ || {}), "xmlns:tools": app.$?.["xmlns:tools"] || "http://schemas.android.com/tools" };
      app["meta-data"] = app["meta-data"] || [];
      const existing = app["meta-data"].find((entry) => entry.$?.["android:name"] === "com.startapp.sdk.APPLICATION_ID");
      if (existing) existing.$["android:value"] = APP_ID;
      else app["meta-data"].push({ $: { "android:name": "com.startapp.sdk.APPLICATION_ID", "android:value": APP_ID } });
    }
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes("com.startapp:inapp-sdk")) {
      mod.modResults.contents = mod.modResults.contents.replace(/dependencies\s*\{/, (match) => `${match}\n    implementation 'com.startapp:inapp-sdk:6.0.0'`);
    }
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    const src = mod.modResults.contents;
    if (src.includes("PackageList(this).packages.apply")) {
      let next = src;
      if (!next.includes(`import ${PACKAGE}.StartIoPackage`)) {
        next = next.replace(/^(package [^\n]+\n)/m, `$1\nimport ${PACKAGE}.StartIoPackage\n`);
      }
      if (!next.includes("add(StartIoPackage())")) {
        next = next.replace(/(PackageList\(this\)\.packages\.apply\s*\{)/, "$1\n          add(StartIoPackage())");
      }
      mod.modResults.contents = next;
    } else if (src.includes("PackageList(this).packages")) {
      throw new Error("Start.io plugin could not register StartIoPackage in MainApplication; inspect the generated Expo application template.");
    }
    return mod;
  });

  config = withDangerousMod(config, ["android", async (mod) => {
    const javaRoot = path.join(mod.modRequest.projectRoot, "android/app/src/main/java/com/mashwarak/startio");
    fs.mkdirSync(javaRoot, { recursive: true });
    for (const filename of ["StartIoPackage.kt", "StartIoBannerViewManager.kt"]) {
      const source = path.join(mod.modRequest.projectRoot, "plugins/startio/android", filename);
      fs.copyFileSync(source, path.join(javaRoot, filename));
    }
    return mod;
  }]);

  return config;
};

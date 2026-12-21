// Limits how many Gradle tasks run at once on Android builds.
//
// The app compiles several native libraries (Skia, Reanimated, Worklets, Screens, SQLite) for two
// processor types. On the EAS build machine, compiling them all at the same time used up the memory
// and the Gradle process was killed. Two at a time is slower but stays within memory.
const { withGradleProperties } = require('expo/config-plugins');

const SETTINGS = {
  'org.gradle.workers.max': '2',
  'org.gradle.parallel': 'false',
};

module.exports = function withGradleWorkers(config) {
  return withGradleProperties(config, (mod) => {
    for (const [key, value] of Object.entries(SETTINGS)) {
      mod.modResults = mod.modResults.filter((item) => !(item.type === 'property' && item.key === key));
      mod.modResults.push({ type: 'property', key, value });
    }
    return mod;
  });
};

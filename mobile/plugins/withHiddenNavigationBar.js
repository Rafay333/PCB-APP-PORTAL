const { withMainActivity } = require('@expo/config-plugins');

const IMPORTS = `import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
`;

const HIDE_FN = `
  private fun hideSystemNavigation() {
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    controller.hide(WindowInsetsCompat.Type.navigationBars())
  }
`;

function withHiddenNavigationBar(config) {
  return withMainActivity(config, (config) => {
    if (config.modResults.language !== 'kt') return config;
    let src = config.modResults.contents;
    if (src.includes('fun hideSystemNavigation')) return config;

    if (!src.includes('import androidx.core.view.WindowInsetsControllerCompat')) {
      src = src.replace(/package [^\n]+\n/, (line) => `${line}\n${IMPORTS}`);
    }

    if (src.includes('override fun onResume()')) {
      src = src.replace(
        'override fun onResume() {\n    super.onResume()',
        'override fun onResume() {\n    super.onResume()\n    hideSystemNavigation()',
      );
    } else {
      src = src.replace(
        /\n}\s*$/,
        `\n  override fun onResume() {\n    super.onResume()\n    hideSystemNavigation()\n  }\n}\n`,
      );
    }

    if (src.includes('override fun onWindowFocusChanged')) {
      src = src.replace(
        'override fun onWindowFocusChanged(hasFocus: Boolean) {\n    super.onWindowFocusChanged(hasFocus)',
        'override fun onWindowFocusChanged(hasFocus: Boolean) {\n    super.onWindowFocusChanged(hasFocus)\n    if (hasFocus) hideSystemNavigation()',
      );
    } else {
      src = src.replace(
        /\n}\s*$/,
        `\n  override fun onWindowFocusChanged(hasFocus: Boolean) {\n    super.onWindowFocusChanged(hasFocus)\n    if (hasFocus) hideSystemNavigation()\n  }\n}\n`,
      );
    }

    const last = src.lastIndexOf('}');
    src = `${src.slice(0, last)}${HIDE_FN}\n${src.slice(last)}`;
    config.modResults.contents = src;
    return config;
  });
}

module.exports = withHiddenNavigationBar;

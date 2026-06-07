<?php
/**
 * Plugin Name: WP Heartbeat
 * Plugin URI: https://github.com/wpops/wp-heartbeat
 * Description: Connects your WordPress site to WP Client Monitor for uptime, performance, and form monitoring.
 * Version: 1.1.0
 * Author: WP Client Monitor
 * License: GPL v2 or later
 * Text Domain: wp-heartbeat
 */

if (!defined('ABSPATH')) {
    exit;
}

define('WP_HEARTBEAT_VERSION', '1.1.0');
define('WP_HEARTBEAT_PLUGIN_FILE', __FILE__);
define('WP_HEARTBEAT_PLUGIN_DIR', plugin_dir_path(__FILE__));

require_once WP_HEARTBEAT_PLUGIN_DIR . 'includes/class-form-discovery.php';
require_once WP_HEARTBEAT_PLUGIN_DIR . 'includes/class-wp-heartbeat.php';

function wp_heartbeat_init() {
    WP_Heartbeat::instance();
}
add_action('plugins_loaded', 'wp_heartbeat_init');

register_activation_hook(__FILE__, array('WP_Heartbeat', 'activate'));
register_deactivation_hook(__FILE__, array('WP_Heartbeat', 'deactivate'));

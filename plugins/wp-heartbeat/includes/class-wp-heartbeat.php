<?php

if (!defined('ABSPATH')) {
    exit;
}

class WP_Heartbeat {
    private static $instance = null;

    const OPTION_PORTAL_URL = 'wp_heartbeat_portal_url';
    const OPTION_SITE_ID = 'wp_heartbeat_site_id';
    const OPTION_PLUGIN_SECRET = 'wp_heartbeat_plugin_secret';
    const CRON_HEARTBEAT = 'wp_heartbeat_send_heartbeat';
    const CRON_FORMS = 'wp_heartbeat_sync_forms';

    public static function instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        add_action('admin_menu', array($this, 'register_settings_page'));
        add_action('admin_init', array($this, 'register_settings'));
        add_action(self::CRON_HEARTBEAT, array($this, 'send_heartbeat'));
        add_action(self::CRON_FORMS, array($this, 'sync_forms'));
        add_filter('cron_schedules', array($this, 'add_cron_intervals'));
    }

    public static function activate() {
        self::migrate_legacy_options();

        if (!wp_next_scheduled(self::CRON_HEARTBEAT)) {
            wp_schedule_event(time(), 'wp_heartbeat_ten_minutes', self::CRON_HEARTBEAT);
        }
        if (!wp_next_scheduled(self::CRON_FORMS)) {
            wp_schedule_event(time(), 'hourly', self::CRON_FORMS);
        }
    }

    public static function deactivate() {
        wp_clear_scheduled_hook(self::CRON_HEARTBEAT);
        wp_clear_scheduled_hook(self::CRON_FORMS);
    }

    private static function migrate_legacy_options() {
        $map = array(
            'site_pulse_portal_url'    => self::OPTION_PORTAL_URL,
            'site_pulse_site_id'       => self::OPTION_SITE_ID,
            'site_pulse_plugin_secret' => self::OPTION_PLUGIN_SECRET,
        );

        foreach ($map as $legacy => $current) {
            $value = get_option($legacy, '');
            if ($value && !get_option($current, '')) {
                update_option($current, $value);
            }
        }
    }

    public function add_cron_intervals($schedules) {
        $schedules['wp_heartbeat_ten_minutes'] = array(
            'interval' => 600,
            'display'  => __('Every 10 Minutes', 'wp-heartbeat'),
        );
        return $schedules;
    }

    public function register_settings_page() {
        add_options_page(
            __('WP Heartbeat', 'wp-heartbeat'),
            __('WP Heartbeat', 'wp-heartbeat'),
            'manage_options',
            'wp-heartbeat',
            array($this, 'render_settings_page')
        );
    }

    public function register_settings() {
        register_setting('wp_heartbeat', self::OPTION_PORTAL_URL, array(
            'type'              => 'string',
            'sanitize_callback' => 'esc_url_raw',
        ));
        register_setting('wp_heartbeat', self::OPTION_SITE_ID, array(
            'type'              => 'string',
            'sanitize_callback' => 'sanitize_text_field',
        ));
        register_setting('wp_heartbeat', self::OPTION_PLUGIN_SECRET, array(
            'type'              => 'string',
            'sanitize_callback' => 'sanitize_text_field',
        ));
    }

    public function render_settings_page() {
        if (!current_user_can('manage_options')) {
            return;
        }

        $portal_url = get_option(self::OPTION_PORTAL_URL, '');
        $site_id = get_option(self::OPTION_SITE_ID, '');
        $secret = get_option(self::OPTION_PLUGIN_SECRET, '');
        $last_sent = get_option('wp_heartbeat_last_heartbeat', '');
        $last_status = get_option('wp_heartbeat_last_status', '');
        $last_forms = get_option('wp_heartbeat_last_forms_sync', '');
        $forms_status = get_option('wp_heartbeat_last_forms_status', '');
        ?>
        <div class="wrap">
            <h1><?php esc_html_e('WP Heartbeat', 'wp-heartbeat'); ?></h1>
            <p><?php esc_html_e('Connect this site to WP Client Monitor. Copy credentials from the portal Sites page.', 'wp-heartbeat'); ?></p>
            <form method="post" action="options.php">
                <?php settings_fields('wp_heartbeat'); ?>
                <table class="form-table" role="presentation">
                    <tr>
                        <th scope="row"><label for="wp_heartbeat_portal_url"><?php esc_html_e('Portal URL', 'wp-heartbeat'); ?></label></th>
                        <td><input name="<?php echo esc_attr(self::OPTION_PORTAL_URL); ?>" id="wp_heartbeat_portal_url" type="url" class="regular-text" value="<?php echo esc_attr($portal_url); ?>" placeholder="https://monitor.example.com" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="wp_heartbeat_site_id"><?php esc_html_e('Site ID', 'wp-heartbeat'); ?></label></th>
                        <td><input name="<?php echo esc_attr(self::OPTION_SITE_ID); ?>" id="wp_heartbeat_site_id" type="text" class="regular-text" value="<?php echo esc_attr($site_id); ?>" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="wp_heartbeat_plugin_secret"><?php esc_html_e('Plugin Secret', 'wp-heartbeat'); ?></label></th>
                        <td><input name="<?php echo esc_attr(self::OPTION_PLUGIN_SECRET); ?>" id="wp_heartbeat_plugin_secret" type="password" class="regular-text" value="<?php echo esc_attr($secret); ?>" autocomplete="off" /></td>
                    </tr>
                </table>
                <?php submit_button(__('Save Settings', 'wp-heartbeat')); ?>
            </form>
            <?php if ($last_sent) : ?>
                <p><strong><?php esc_html_e('Last heartbeat:', 'wp-heartbeat'); ?></strong> <?php echo esc_html($last_sent); ?> — <?php echo esc_html($last_status); ?></p>
            <?php endif; ?>
            <?php if ($last_forms) : ?>
                <p><strong><?php esc_html_e('Last form sync:', 'wp-heartbeat'); ?></strong> <?php echo esc_html($last_forms); ?> — <?php echo esc_html($forms_status); ?></p>
            <?php endif; ?>
            <p>
                <a href="<?php echo esc_url(admin_url('admin-post.php?action=wp_heartbeat_test_heartbeat')); ?>" class="button"><?php esc_html_e('Send test heartbeat', 'wp-heartbeat'); ?></a>
                <a href="<?php echo esc_url(admin_url('admin-post.php?action=wp_heartbeat_sync_forms_now')); ?>" class="button"><?php esc_html_e('Sync forms now', 'wp-heartbeat'); ?></a>
            </p>
        </div>
        <?php
    }

    public function send_heartbeat() {
        $portal_url = rtrim(get_option(self::OPTION_PORTAL_URL, ''), '/');
        $site_id = get_option(self::OPTION_SITE_ID, '');
        $secret = get_option(self::OPTION_PLUGIN_SECRET, '');

        if (empty($portal_url) || empty($site_id) || empty($secret)) {
            return;
        }

        $endpoint = $portal_url . '/api/plugin/heartbeat';
        $body = wp_json_encode(array(
            'wp_version'      => get_bloginfo('version'),
            'php_version'     => PHP_VERSION,
            'plugin_version'  => WP_HEARTBEAT_VERSION,
        ));

        $response = wp_remote_post($endpoint, array(
            'timeout' => 15,
            'headers' => array(
                'Content-Type'    => 'application/json',
                'X-Site-Id'       => $site_id,
                'X-Plugin-Secret' => $secret,
            ),
            'body' => $body,
        ));

        $status = is_wp_error($response)
            ? $response->get_error_message()
            : 'HTTP ' . wp_remote_retrieve_response_code($response);

        update_option('wp_heartbeat_last_heartbeat', current_time('mysql'));
        update_option('wp_heartbeat_last_status', $status);
    }

    public function sync_forms() {
        $portal_url = rtrim(get_option(self::OPTION_PORTAL_URL, ''), '/');
        $site_id = get_option(self::OPTION_SITE_ID, '');
        $secret = get_option(self::OPTION_PLUGIN_SECRET, '');

        if (empty($portal_url) || empty($site_id) || empty($secret)) {
            return;
        }

        $forms = WP_Heartbeat_Form_Discovery::discover_all();
        $endpoint = $portal_url . '/api/plugin/forms';
        $body = wp_json_encode(array('forms' => $forms));

        $response = wp_remote_post($endpoint, array(
            'timeout' => 20,
            'headers' => array(
                'Content-Type'    => 'application/json',
                'X-Site-Id'       => $site_id,
                'X-Plugin-Secret' => $secret,
            ),
            'body' => $body,
        ));

        $status = is_wp_error($response)
            ? $response->get_error_message()
            : 'HTTP ' . wp_remote_retrieve_response_code($response) . ' (' . count($forms) . ' forms)';

        update_option('wp_heartbeat_last_forms_sync', current_time('mysql'));
        update_option('wp_heartbeat_last_forms_status', $status);
    }
}

add_action('admin_post_wp_heartbeat_test_heartbeat', function () {
    if (!current_user_can('manage_options')) {
        wp_die(__('Unauthorized', 'wp-heartbeat'));
    }
    WP_Heartbeat::instance()->send_heartbeat();
    wp_safe_redirect(admin_url('options-general.php?page=wp-heartbeat&heartbeat=sent'));
    exit;
});

add_action('admin_post_wp_heartbeat_sync_forms_now', function () {
    if (!current_user_can('manage_options')) {
        wp_die(__('Unauthorized', 'wp-heartbeat'));
    }
    WP_Heartbeat::instance()->sync_forms();
    wp_safe_redirect(admin_url('options-general.php?page=wp-heartbeat&forms=synced'));
    exit;
});

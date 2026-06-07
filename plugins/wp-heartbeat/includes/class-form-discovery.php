<?php

if (!defined('ABSPATH')) {
    exit;
}

class WP_Heartbeat_Form_Discovery {
    public static function discover_all() {
        $forms = array_merge(
            self::discover_cf7(),
            self::discover_wpforms()
        );
        return $forms;
    }

    private static function discover_cf7() {
        if (!class_exists('WPCF7_ContactForm')) {
            return array();
        }

        $forms = array();
        $items = WPCF7_ContactForm::find();

        foreach ($items as $form) {
            $id = (string) $form->id();
            $forms[] = array(
                'external_id'  => $id,
                'name'         => $form->title(),
                'plugin_type'  => 'cf7',
                'page_url'     => self::find_page_url_for_shortcode('contact-form-7', $id),
            );
        }

        return $forms;
    }

    private static function discover_wpforms() {
        if (!function_exists('wpforms')) {
            return array();
        }

        $posts = get_posts(array(
            'post_type'      => 'wpforms',
            'post_status'    => 'publish',
            'posts_per_page' => -1,
        ));

        $forms = array();
        foreach ($posts as $post) {
            $id = (string) $post->ID;
            $forms[] = array(
                'external_id'  => $id,
                'name'         => $post->post_title,
                'plugin_type'  => 'wpforms',
                'page_url'     => self::find_page_url_for_shortcode('wpforms', $id),
            );
        }

        return $forms;
    }

    private static function find_page_url_for_shortcode($tag, $form_id) {
        $patterns = array(
            '[' . $tag . ' id="' . $form_id . '"]',
            '[' . $tag . " id='" . $form_id . "']",
            '[' . $tag . ' id=' . $form_id . ']',
        );

        $query = new WP_Query(array(
            'post_type'              => array('page', 'post'),
            'post_status'            => 'publish',
            'posts_per_page'         => 1,
            's'                      => $patterns[0],
            'no_found_rows'          => true,
            'update_post_meta_cache' => false,
            'update_post_term_cache' => false,
        ));

        if ($query->have_posts()) {
            return get_permalink($query->posts[0]->ID);
        }

        global $wpdb;
        $like = '%' . $wpdb->esc_like('[' . $tag) . '%' . $wpdb->esc_like($form_id) . '%]%';
        $post_id = $wpdb->get_var(
            $wpdb->prepare(
                "SELECT ID FROM {$wpdb->posts}
                 WHERE post_status = 'publish'
                 AND post_type IN ('page', 'post')
                 AND post_content LIKE %s
                 LIMIT 1",
                $like
            )
        );

        if ($post_id) {
            return get_permalink($post_id);
        }

        return home_url('/');
    }
}

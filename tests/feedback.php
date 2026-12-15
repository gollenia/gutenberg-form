<?php

declare(strict_types=1);

require_once __DIR__ . '/../includes/Http/ResponseContent.php';

use Contexis\GutenbergForm\Http\ResponseContent;

function get_post($id) { return $id === 0 ? null : (object) ['post_content' => 'content']; }
function get_post_meta($id, $key, $single) { return $GLOBALS['message']; }
function parse_blocks($content) { return $GLOBALS['blocks']; }
function render_block($block) { return '<p>Legacy</p>'; }
function __($message, $domain) { return $message; }
function wp_kses_post($message) { return strip_tags($message, '<p><strong><a>'); }
function wpautop($message) { return str_starts_with($message, '<p>') ? $message : '<p>' . $message . '</p>'; }
function expect($condition, $description) { if (!$condition) throw new RuntimeException($description); }

$GLOBALS['message'] = '';
$GLOBALS['blocks'] = [['blockName' => 'gutenberg-form/form-container', 'innerBlocks' => []]];
$default = ResponseContent::get_html(1);
expect(str_contains($default['html'], 'Thank you for your message.'), 'The default feedback must be displayed.');
expect(str_contains($default['html'], 'gbf-success-message'), 'The default feedback must include the success styling.');

$GLOBALS['blocks'][0]['innerBlocks'] = [['blockName' => 'gutenberg-form/response', 'attrs' => [], 'innerBlocks' => []]];
expect(ResponseContent::get_html(1)['html'] === '<p>Legacy</p>', 'Existing block feedback must remain available.');
$GLOBALS['blocks'][0]['innerBlocks'][0]['blockName'] = 'gutenberg-form/mail-editor';
expect(ResponseContent::get_html(1)['html'] === '<p>Legacy</p>', 'Older mail-editor feedback must remain available.');

$GLOBALS['message'] = '<p>Thank you <strong>very much</strong> <a href="https://example.com">here</a><script>bad</script></p>';
$custom = ResponseContent::get_html(1)['html'];
expect(str_contains($custom, '<strong>very much</strong>') && str_contains($custom, '<a href='), 'Formatting and links must be preserved.');
expect(!str_contains($custom, '<script>'), 'Custom feedback must be sanitized.');
expect(!str_contains($custom, 'Legacy'), 'The custom message must take precedence over block feedback.');
expect(ResponseContent::get_html(0) === false, 'An unknown form must not receive feedback.');

echo "Feedback response tests passed\n";

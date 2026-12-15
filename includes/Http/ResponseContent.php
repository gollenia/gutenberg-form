<?php

declare(strict_types=1);

namespace Contexis\GutenbergForm\Http;

final class ResponseContent
{
	public static function get_html($id): array|false
	{
		$form = get_post($id);
		if (!$form) {
			return false;
		}

		$message = trim((string) get_post_meta($id, '_feedback_message', true));
		if ($message !== '') {
			return self::format_message($message);
		}

		$blocks = parse_blocks($form->post_content);
		$formContainer = self::searchRecursiveBlock(
			$blocks,
			'gutenberg-form/form-container'
		);

		if (!$formContainer) {
			return self::format_message(__('Thank you for your message.', 'gutenberg-form'));
		}

		$responseBlock = self::searchRecursiveBlock(
			$formContainer['innerBlocks'] ?? [],
			'gutenberg-form/response'
		);

		if (!$responseBlock) {
			$responseBlock = self::searchRecursiveBlock(
				$formContainer['innerBlocks'] ?? [],
				'gutenberg-form/mail-editor'
			);
		}

		if (!$responseBlock) {
			return self::format_message(__('Thank you for your message.', 'gutenberg-form'));
		}

		return ['html' => render_block($responseBlock), 'attributes' => $responseBlock['attrs']];
	}

	private static function format_message(string $message): array
	{
		return ['html' => '<div class="gbf-success-message">' . wpautop(wp_kses_post($message)) . '</div>', 'attributes' => []];
	}

	private static function searchRecursiveBlock(array $blocks, string $blockName): array|false
	{
		foreach ($blocks as $block) {
			if (($block['blockName'] ?? null) === $blockName) {
				return $block;
			}

			$found = self::searchRecursiveBlock($block['innerBlocks'] ?? [], $blockName);
			if ($found) {
				return $found;
			}
		}

		return false;
	}
}

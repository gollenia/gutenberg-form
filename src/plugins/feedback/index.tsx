import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
	Button,
	Popover,
	TextControl,
	Toolbar,
	ToolbarButton,
} from '@wordpress/components';
import { useEntityProp } from '@wordpress/core-data';
import { useSelect } from '@wordpress/data';
import { PluginDocumentSettingPanel } from '@wordpress/editor';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { formatBold, formatItalic, link } from '@wordpress/icons';
import './style.scss';

type BlockNode = { name: string; innerBlocks?: BlockNode[] };
type EditorSelector = { getCurrentPostType: () => string };
type BlockSelector = { getBlocks: () => BlockNode[] };
const hasLegacyFeedback = (blocks: BlockNode[]): boolean =>
	blocks.some(
		(block) =>
			['gutenberg-form/response', 'gutenberg-form/mail-editor'].includes(
				block.name,
			) || hasLegacyFeedback(block.innerBlocks ?? []),
	);

const FeedbackEditor = ({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) => {
	const changeRef = useRef(onChange);
	changeRef.current = onChange;
	const [linkOpen, setLinkOpen] = useState(false);
	const [url, setUrl] = useState('');
	const [, refresh] = useState(0);
	const editor = useEditor({
		immediatelyRender: false,
		extensions: [
			StarterKit.configure({
				link: { openOnClick: false },
				heading: false,
				blockquote: false,
				codeBlock: false,
				horizontalRule: false,
			}),
		],
		content: value,
		onUpdate: ({ editor: current }) =>
			changeRef.current(current.isEmpty ? '' : current.getHTML()),
		onSelectionUpdate: () => refresh((version) => version + 1),
		editorProps: {
			attributes: {
				'aria-label': __(
					'Message after successful submission',
					'gutenberg-form',
				),
			},
		},
	});

	useEffect(() => {
		if (
			editor &&
			value !== editor.getHTML() &&
			!(value === '' && editor.isEmpty)
		) {
			editor.commands.setContent(value, { emitUpdate: false });
		}
	}, [editor, value]);

	return (
		<div className="gbf-feedback-editor">
			<Toolbar label={__('Feedback formatting', 'gutenberg-form')}>
				<ToolbarButton
					icon={formatBold}
					label={__('Bold', 'gutenberg-form')}
					isActive={editor?.isActive('bold')}
					onClick={() => editor?.chain().focus().toggleBold().run()}
				/>
				<ToolbarButton
					icon={formatItalic}
					label={__('Italic', 'gutenberg-form')}
					isActive={editor?.isActive('italic')}
					onClick={() => editor?.chain().focus().toggleItalic().run()}
				/>
				<ToolbarButton
					icon={link}
					label={__('Link', 'gutenberg-form')}
					isActive={editor?.isActive('link')}
					onClick={() => {
						const { href } = editor?.getAttributes('link') ?? {};
						setUrl(typeof href === 'string' ? href : '');
						setLinkOpen(true);
					}}
				/>
			</Toolbar>
			{linkOpen && (
				<Popover onClose={() => setLinkOpen(false)}>
					<div className="gbf-feedback-editor__link">
						<TextControl
							label={__('Link URL', 'gutenberg-form')}
							value={url}
							onChange={setUrl}
						/>
						<Button
							variant="primary"
							onClick={() => {
								const safe = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(
									url.trim(),
								);
								if (safe)
									editor
										?.chain()
										.focus()
										.extendMarkRange('link')
										.setLink({ href: url.trim() })
										.run();
								else if (!url.trim())
									editor
										?.chain()
										.focus()
										.extendMarkRange('link')
										.unsetLink()
										.run();
								setLinkOpen(false);
							}}
						>
							{__('Apply', 'gutenberg-form')}
						</Button>
					</div>
				</Popover>
			)}
			<EditorContent editor={editor} />
		</div>
	);
};

const FeedbackOptions = () => {
	const postType = useSelect(
		(select) =>
			(select('core/editor') as unknown as EditorSelector).getCurrentPostType(),
		[],
	);
	const legacy = useSelect(
		(select) =>
			hasLegacyFeedback(
				(select('core/block-editor') as unknown as BlockSelector).getBlocks(),
			),
		[],
	);
	const [meta, setMeta] = useEntityProp('postType', postType || 'post', 'meta');

	if (postType !== 'gbf-form') return null;

	const { _feedback_message: feedbackMessage } = (meta ?? {}) as {
		_feedback_message?: unknown;
	};
	const message = typeof feedbackMessage === 'string' ? feedbackMessage : '';
	return (
		<PluginDocumentSettingPanel
			name="feedback-settings"
			title={__('Feedback', 'gutenberg-form')}
		>
			<p>{__('Message after successful submission', 'gutenberg-form')}</p>
			<FeedbackEditor
				value={message}
				onChange={(value) => setMeta({ ...meta, _feedback_message: value })}
			/>
			<p className="gbf-feedback-editor__help">
				{legacy && !message
					? __(
							'This form currently uses its existing feedback blocks. Enter a message here to replace them.',
							'gutenberg-form',
						)
					: __(
							'Leave empty to use the default message: Thank you for your message.',
							'gutenberg-form',
						)}
			</p>
		</PluginDocumentSettingPanel>
	);
};

export default {
	name: 'feedback-settings',
	settings: { render: FeedbackOptions, icon: 'edit' },
};

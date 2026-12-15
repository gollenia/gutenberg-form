import {
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { TabPanel } from '@wordpress/components';
import { select, useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

type ContainerChildBlock = ReturnType<typeof createBlock>;
type EditorSelector = { getCurrentPostType: () => string };
type BlockSelector = { getBlocks: (clientId: string) => ContainerChildBlock[] };
type BlockActions = {
	replaceInnerBlocks: (
		clientId: string,
		blocks: ContainerChildBlock[],
		updateSelection: boolean,
	) => void;
	selectBlock: (clientId: string) => void;
};

type ContainerEditProps = {
	context?: { postType?: string };
	clientId: string;
	setAttributes: (attributes: { recordId: string }) => void;
	attributes: { recordId?: string };
};

export default function Edit(props: ContainerEditProps) {
	if (props.context?.postType !== 'gbf-form') {
		return (
			<div className="gbf-alert">
				<h3>
					{__(
						'This block is only usable in the forms post type',
						'gutenberg-form',
					)}
				</h3>
				<p>
					{__(
						'If you want to add a form to this page, use the Form block',
						'gutenberg-form',
					)}
				</p>
			</div>
		);
	}
	return <FormContainerEdit {...props} />;
}

function FormContainerEdit(props: ContainerEditProps) {
	const { clientId, setAttributes } = props;

	const [activeTab, setActiveTab] = useState<'fields' | 'response'>('fields');
	const lastSelectedTab = useRef<'fields' | 'response' | null>(null);
	const blockProps = useBlockProps();
	const postType = useSelect(
		() =>
			(select('core/editor') as unknown as EditorSelector).getCurrentPostType(),
		[],
	);

	if (postType === 'gbf-form') {
		document
			.getElementsByClassName('edit-post-fullscreen-mode-close')[0]
			?.setAttribute('href', 'edit.php?post_type=gbf-form');
	}

	useEffect(() => {
		if (props.attributes.recordId !== clientId) {
			setAttributes({ recordId: clientId });
		}
	}, [clientId, props.attributes.recordId, setAttributes]);

	const childBlocks = useSelect(
		(selectFn) =>
			(selectFn(blockEditorStore) as unknown as BlockSelector).getBlocks(
				clientId,
			),
		[clientId],
	);

	const innerBlocksProps = useInnerBlocksProps(blockProps, {
		allowedBlocks: ['gutenberg-form/response', 'gutenberg-form/form-fields'],
		renderAppender: () => null,
	});

	const { replaceInnerBlocks, selectBlock } = useDispatch(
		blockEditorStore,
	) as unknown as BlockActions;

	useEffect(() => {
		const hasResponse = childBlocks.some(
			(block) => block.name === 'gutenberg-form/response',
		);
		const legacyMailEditor = childBlocks.find(
			(block) => block.name === 'gutenberg-form/mail-editor',
		);

		if (hasResponse || !legacyMailEditor) {
			return;
		}

		const nextBlocks = childBlocks.map((block) =>
			block.clientId !== legacyMailEditor.clientId
				? block
				: createBlock(
						'gutenberg-form/response',
						{
							lock: { remove: true, move: true },
						},
						block.innerBlocks ?? [],
					),
		);

		replaceInnerBlocks(clientId, nextBlocks, false);
	}, [childBlocks, clientId, replaceInnerBlocks]);

	useEffect(() => {
		if (lastSelectedTab.current === activeTab) {
			return;
		}

		const targetName =
			activeTab === 'response'
				? 'gutenberg-form/response'
				: 'gutenberg-form/form-fields';
		const targetBlock = childBlocks.find((block) => block.name === targetName);

		if (targetBlock) {
			selectBlock(targetBlock.clientId);
			lastSelectedTab.current = activeTab;
		}
	}, [activeTab, childBlocks, selectBlock]);

	useEffect(() => {
		childBlocks.forEach((block) => {
			if (
				block.name !== 'gutenberg-form/response' &&
				block.name !== 'gutenberg-form/form-fields'
			) {
				return;
			}

			const element = document.querySelector<HTMLElement>(
				`[data-block="${block.clientId}"]`,
			);

			if (!element) {
				return;
			}

			const shouldShow =
				(activeTab === 'response' &&
					block.name === 'gutenberg-form/response') ||
				(activeTab === 'fields' && block.name === 'gutenberg-form/form-fields');

			element.style.display = shouldShow ? '' : 'none';
			element.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
		});
	}, [activeTab, childBlocks]);

	return (
		<form autoComplete="off" className="ctx-form-form">
			<TabPanel
				className="ctx-form-form__tabs"
				activeClass="is-active"
				onSelect={(tabName: string) =>
					setActiveTab((tabName as 'fields' | 'response') ?? 'fields')
				}
				tabs={[
					{ name: 'fields', title: __('Form', 'gutenberg-form') },
					...(childBlocks.some(
						(block) => block.name === 'gutenberg-form/response',
					)
						? [{ name: 'response', title: __('Feedback', 'gutenberg-form') }]
						: []),
				]}
			>
				{() => (
					<div
						{...innerBlocksProps}
						className={[
							innerBlocksProps.className,
							'ctx-form-form__wrapper',
							`is-editing-${activeTab}`,
						]
							.filter(Boolean)
							.join(' ')}
					/>
				)}
			</TabPanel>
		</form>
	);
}

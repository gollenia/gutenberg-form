import { Form } from '@contexis/wp-ui/form';
import { createRoot } from '@wordpress/element';
import './frontend.scss';

const gbfInit = (): void => {
	const forms = document.querySelectorAll<HTMLElement>('.gbf-form');

	if (forms.length === 0) {
		return;
	}

	forms.forEach((form) => {
		const id = form.getAttribute('data-id');
		const pageId = form.getAttribute('data-page') ?? '';
		const formUrl = form.getAttribute('data-form-url') ?? '';
		const submitUrl = form.getAttribute('data-submit-url') ?? '';

		if (!id || !formUrl || !submitUrl) {
			return;
		}

		createRoot(form).render(
			<Form
				data={[]}
				formUrl={formUrl}
				onSubmit={undefined}
				submitUrl={submitUrl}
				extraData={{ id, page_id: pageId }}
				validate={true}
				onStateChange={(status) => {
					if (status !== 'SUCCESS') return;
					requestAnimationFrame(() => {
						const response = form.querySelector<HTMLElement>(
							'.ctx-form__response--show',
						);
						response?.setAttribute('tabindex', '-1');
						response?.focus();
					});
				}}
			/>,
		);
	});
};

gbfInit();

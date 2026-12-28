import app from 'flarum/forum/app';
import FormModal, { IFormModalAttrs } from 'flarum/common/components/FormModal';
import Button from 'flarum/common/components/Button';
import Stream from 'flarum/common/utils/Stream';
import extractText from 'flarum/common/utils/extractText';
import type User from 'flarum/common/models/User';
import type CustomProfilePage from '../models/CustomProfilePage';
import type Mithril from 'mithril';

export interface IEditCustomPageModalAttrs extends IFormModalAttrs {
  user: User;
  customPage?: CustomProfilePage | null;
  onSave?: (page: CustomProfilePage) => void;
}

export default class EditCustomPageModal extends FormModal<IEditCustomPageModalAttrs> {
  contentText!: Stream<string>;
  loading: boolean = false;
  textareaElement: HTMLTextAreaElement | null = null;

  oninit(vnode: Mithril.Vnode<IEditCustomPageModalAttrs, this>) {
    super.oninit(vnode);

    let initialContent = '';

    if (this.attrs.customPage) {
      initialContent = this.attrs.customPage.content() || '';
    } else {
      const template = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.default_template') || '';
      initialContent = template;
    }

    this.contentText = Stream(initialContent);
  }

  className() {
    return 'EditCustomPageModal Modal--large';
  }

  title() {
    return app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.title');
  }

  content() {
    const format = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.content_format') || 'markdown';
    const isMarkdown = format === 'markdown';

    return m('.Modal-body', [
      m('.Form', [
        this.renderFormatInfo(format),
        isMarkdown && this.renderMarkdownToolbar(),
        m('.Form-group', [this.renderTextarea()]),
        m('.Form-group.EditCustomPageModal-actions', [
          Button.component(
            {
              type: 'submit',
              className: 'Button Button--primary',
              loading: this.loading,
              disabled: this.loading,
            },
            app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.submit_button')
          ),
          ' ',
          Button.component(
            {
              className: 'Button',
              disabled: this.loading,
              onclick: () => this.hide(),
            },
            app.translator.trans('huseyinfiliz-custom-profile-page.forum.profile_tab.cancel_button')
          ),
        ]),
      ]),
    ]);
  }

  renderFormatInfo(format: string) {
    let icon = '';
    let text: Mithril.Children = '';

    if (format === 'markdown') {
      icon = 'fab fa-markdown';
      text = app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.markdown_help');
    } else if (format === 'html') {
      const allowedTags = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.allowed_html_tags') || '';
      icon = 'fab fa-html5';
      text = app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.html_help', { tags: allowedTags });
    } else {
      icon = 'fas fa-align-left';
      text = app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.text_help');
    }

    return m('.Alert.EditCustomPageModal-formatInfo', [m('i.icon', { className: icon }), m('span', text)]);
  }

  renderMarkdownToolbar() {
    return m('.MarkdownToolbar.ButtonGroup', [
      this.toolbarButton('heading', 'fas fa-heading', '\n## ', ''),
      this.toolbarButton('bold', 'fas fa-bold', '**', '**'),
      this.toolbarButton('italic', 'fas fa-italic', '*', '*'),
      this.toolbarButton('strikethrough', 'fas fa-strikethrough', '~~', '~~'),
      this.toolbarButton('quote', 'fas fa-quote-left', '\n> ', ''),
      this.toolbarButton('spoiler', 'fas fa-eye-slash', '>!', '!<'),
      this.toolbarButton('code', 'fas fa-code', '`', '`'),
      this.toolbarButton('link', 'fas fa-link', '[', '](url)'),
      this.toolbarButton('image', 'fas fa-image', '![', '](image-url)'),
      this.toolbarButton('bulleted_list', 'fas fa-list-ul', '\n- ', ''),
      this.toolbarButton('numbered_list', 'fas fa-list-ol', '\n1. ', ''),
      this.toolbarButton('mention', 'fas fa-at', '@', ''),
    ]);
  }

  toolbarButton(key: string, icon: string, before: string, after: string) {
    const label = extractText(app.translator.trans(`huseyinfiliz-custom-profile-page.forum.edit_modal.toolbar.${key}`));

    return m(
      'button.Button.Button--icon.Button--link',
      {
        type: 'button',
        title: label,
        'aria-label': label,
        onclick: (e: Event) => {
          e.preventDefault();
          this.insertMarkdown(before, after);
        },
      },
      m('i', { className: icon })
    );
  }

  insertMarkdown(before: string, after: string) {
    if (!this.textareaElement) return;

    const textarea = this.textareaElement;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = this.contentText();
    const selectedText = text.substring(start, end);

    const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);

    this.contentText(newText);

    setTimeout(() => {
      const newCursorPos = start + before.length + selectedText.length;
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      m.redraw();
    }, 0);
  }

  renderTextarea() {
    return m('textarea.FormControl', {
      name: 'content',
      rows: 20,
      value: this.contentText(),
      oninput: (e: InputEvent) => {
        this.contentText((e.target as HTMLTextAreaElement).value);
      },
      oncreate: (vnode: Mithril.VnodeDOM) => {
        this.textareaElement = vnode.dom as HTMLTextAreaElement;
      },
      placeholder: app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.content_placeholder'),
      disabled: this.loading,
    });
  }

  onsubmit(e: SubmitEvent) {
    e.preventDefault();
    if (this.loading) return;

    this.loading = true;
    this.alertAttrs = null;

    const content = this.contentText();
    const request = this.attrs.customPage
      ? this.attrs.customPage.save({ content }, { errorHandler: this.onerror.bind(this) })
      : app.store
          .createRecord<CustomProfilePage>('custom-profile-pages')
          .save({ userId: Number(this.attrs.user.id()), content }, { errorHandler: this.onerror.bind(this) });

    request
      .then((page) => {
        this.loading = false;
        this.attrs.onSave?.(page);
        this.hide();
        m.redraw();
      })
      .catch(() => {
        this.loading = false;

        if (!this.alertAttrs) {
          app.alerts.show({ type: 'error' }, app.translator.trans('huseyinfiliz-custom-profile-page.forum.edit_modal.error'));
        }

        m.redraw();
      });
  }
}

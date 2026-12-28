import app from 'flarum/admin/app';
import type ExtensionPage from 'flarum/admin/components/ExtensionPage';
import Icon from 'flarum/common/components/Icon';
import CustomProfilePageAdminPage from './components/CustomProfilePageAdminPage';

app.initializers.add('huseyinfiliz/custom-profile-page', () => {
  app.registry
    .for('huseyinfiliz-custom-profile-page')
    .registerPage(CustomProfilePageAdminPage)
    .registerTab(
      {
        id: 'general',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.tabs.general'),
        icon: 'fas fa-sliders-h',
      },
      20
    )
    .registerTab(
      {
        id: 'template',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.tabs.template'),
        icon: 'fas fa-file-code',
      },
      10
    )
    .registerSection(
      {
        id: 'appearance',
        tab: 'general',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.appearance'),
        description: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.appearance_description'),
        icon: 'fas fa-id-card',
      },
      30
    )
    .registerSection(
      {
        id: 'formatting',
        tab: 'general',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.formatting'),
        description: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.formatting_description'),
        icon: 'fas fa-code',
      },
      20
    )
    .registerSection(
      {
        id: 'template',
        tab: 'template',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.template'),
        description: app.translator.trans('huseyinfiliz-custom-profile-page.admin.sections.template_description'),
        icon: 'fas fa-file-code',
      },
      10
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.tab_title',
        section: 'appearance',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.tab_title'),
        type: 'text',
        default: 'Custom Page',
      },
      30
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.tab_icon',
        section: 'appearance',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.tab_icon'),
        type: 'icon',
        default: 'fas fa-file-alt',
        placeholder: 'fas fa-file-alt',
        help: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.tab_icon_help'),
      },
      20
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.url_slug',
        section: 'appearance',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.url_slug'),
        type: 'text',
        placeholder: 'customPage',
        default: 'customPage',
        help: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.url_slug_help'),
      },
      10
    )
    .registerSetting(
      Object.assign(
        function (this: ExtensionPage) {
          const title = this.setting('huseyinfiliz-custom-profile-page.tab_title', 'Custom Page')() || 'Custom Page';
          const icon = (this.setting('huseyinfiliz-custom-profile-page.tab_icon', 'fas fa-file-alt')() || 'fas fa-file-alt').trim();
          const rawSlug = this.setting('huseyinfiliz-custom-profile-page.url_slug', 'customPage')() || 'customPage';
          const slug = rawSlug.replace(/^\/+|\/+$/g, '') || 'customPage';

          return (
            <div className="Form-group CppAdmin-preview">
              <div className="CppAdmin-preview-label">{app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.preview_label')}</div>
              <div className="CppAdmin-preview-row">
                <span className="CppAdmin-preview-tab">
                  <Icon name={icon} />
                  <span>{title}</span>
                </span>
                <code className="CppAdmin-preview-url">/u/username/{slug}</code>
              </div>
            </div>
          );
        },
        { section: 'appearance' }
      ),
      5,
      'huseyinfiliz-custom-profile-page.tab_preview'
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.content_format',
        section: 'formatting',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.content_format'),
        type: 'select',
        options: {
          markdown: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.format_markdown'),
          html: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.format_html'),
          text: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.format_text'),
        },
        default: 'markdown',
      },
      30
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.allowed_html_tags',
        section: 'formatting',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.allowed_html_tags'),
        type: 'text',
        default: 'b,i,u,strong,em,a,br,p,ul,ol,li,blockquote,code,pre',
        placeholder: 'b,i,u,strong,em,a,br,p,ul,ol,li,blockquote,code,pre',
        help: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.allowed_html_tags_help'),
      },
      20
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.enable_media_embeds',
        section: 'formatting',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.enable_media_embeds'),
        type: 'boolean',
        help: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.enable_media_embeds_help'),
        default: true,
      },
      10
    )
    .registerSetting(
      {
        setting: 'huseyinfiliz-custom-profile-page.default_template',
        section: 'template',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.default_template'),
        type: 'textarea',
        rows: 16,
        className: 'CppAdmin-templateInput',
        placeholder: '',
        help: app.translator.trans('huseyinfiliz-custom-profile-page.admin.settings.default_template_help'),
      },
      10
    )
    .registerPermission(
      {
        icon: 'fas fa-edit',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.permissions.edit_own'),
        permission: 'user.editOwnCustomPage',
      },
      'start',
      95
    )
    .registerPermission(
      {
        icon: 'fas fa-eye',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.permissions.view'),
        permission: 'user.viewCustomPage',
        allowGuest: true,
      },
      'view',
      95
    )
    .registerPermission(
      {
        icon: 'fas fa-user-shield',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.permissions.moderate'),
        permission: 'user.moderateCustomPage',
      },
      'moderate',
      95
    );
});

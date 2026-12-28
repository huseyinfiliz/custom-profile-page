import app from 'flarum/admin/app';
import Component from 'flarum/common/Component';
import Avatar from 'flarum/common/components/Avatar';
import Button from 'flarum/common/components/Button';
import Icon from 'flarum/common/components/Icon';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import humanTime from 'flarum/common/helpers/humanTime';
import extractText from 'flarum/common/utils/extractText';
import type Mithril from 'mithril';
import type CustomProfilePage from '../../common/models/CustomProfilePage';

const PAGE_LIMIT = 20;

export default class PagesTab extends Component {
  pages: CustomProfilePage[] = [];
  loading = true;
  loadingMore = false;
  hasMore = false;
  total: number | null = null;
  error = false;
  deletingId: string | null = null;

  oninit(vnode: Mithril.Vnode) {
    super.oninit(vnode);
    this.loadPages(false);
  }

  async loadPages(append: boolean) {
    if (append) {
      this.loadingMore = true;
    } else {
      this.loading = true;
      this.error = false;
    }
    m.redraw();

    const offset = append ? this.pages.length : 0;

    try {
      const response = await app.store.find<CustomProfilePage[]>('custom-profile-pages', {
        include: 'user',
        sort: '-updatedAt',
        page: {
          offset,
          limit: PAGE_LIMIT,
        },
      });

      const batch = Array.from(response);
      const total = response.payload?.meta?.page?.total;

      this.pages = append ? [...this.pages, ...batch] : batch;
      this.total = typeof total === 'number' ? total : this.pages.length;
      this.hasMore = typeof total === 'number' ? this.pages.length < total : batch.length === PAGE_LIMIT;
      this.error = false;
    } catch {
      this.error = true;
      if (!append) {
        this.pages = [];
        this.total = null;
        this.hasMore = false;
      }
    } finally {
      this.loading = false;
      this.loadingMore = false;
      m.redraw();
    }
  }

  view() {
    const countLabel = this.total !== null ? app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.count', { count: this.total }) : null;

    return (
      <div className="CppAdmin-pages">
        <div className="CppAdmin-sectionHeader">
          <h3>
            <span className="CppAdmin-headingIcon">
              <Icon name="fas fa-file-alt" />
            </span>
            <span>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.title')}</span>
            {countLabel && <span className="CppAdmin-countBadge">{countLabel}</span>}
          </h3>
          <Button className="Button" icon="fas fa-sync-alt" loading={this.loading} disabled={this.loading} onclick={() => this.loadPages(false)}>
            {app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.refresh')}
          </Button>
        </div>

        {this.loading ? (
          <LoadingIndicator />
        ) : this.error ? (
          <div className="CppAdmin-emptyState">
            <Icon name="fas fa-exclamation-triangle" />
            <p>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.load_error')}</p>
          </div>
        ) : (
          <div className="CppAdmin-cardList">
            <div className="CppAdmin-cardList-header">
              <div>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.column_user')}</div>
              <div>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.column_preview')}</div>
              <div>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.column_updated')}</div>
              <div className="CppAdmin-cardList-headerActions">
                {app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.column_actions')}
              </div>
            </div>

            {this.pages.length === 0 ? (
              <div className="CppAdmin-emptyState">
                <Icon name="fas fa-file-alt" />
                <p>{app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.empty')}</p>
              </div>
            ) : (
              this.pages.map((page) => this.renderRow(page))
            )}
          </div>
        )}

        {this.hasMore && !this.loading && (
          <div className="CppAdmin-loadMore">
            <Button className="Button" loading={this.loadingMore} disabled={this.loadingMore} onclick={() => this.loadPages(true)}>
              {app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.load_more')}
            </Button>
          </div>
        )}
      </div>
    );
  }

  renderRow(page: CustomProfilePage) {
    const user = page.user() || null;
    const displayName = user
      ? user.displayName()
      : extractText(app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.unknown_user', { id: page.userId() }));
    const snippet = this.contentPreview(page);
    const updatedAt = page.updatedAt();
    const profileUrl = this.profileUrl(page);
    const viewLabel = extractText(app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.view_button'));
    const deleteLabel = extractText(app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.delete_button'));

    return (
      <div className="CppAdmin-cardList-item" key={page.id()}>
        <div className="CppAdmin-cardList-cell CppAdmin-cardList-cell--user">
          <Avatar user={user} className="CppAdmin-avatar" />
          <div className="CppAdmin-userMeta">
            <div className="CppAdmin-userName">{displayName}</div>
            {user && <div className="CppAdmin-userHandle">@{user.username()}</div>}
          </div>
        </div>

        <div className="CppAdmin-cardList-cell CppAdmin-cardList-cell--preview">
          {snippet ? (
            <span className="CppAdmin-snippet">{snippet}</span>
          ) : (
            <span className="CppAdmin-snippet CppAdmin-snippet--empty">
              {app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.empty_content')}
            </span>
          )}
        </div>

        <div className="CppAdmin-cardList-cell CppAdmin-cardList-cell--muted">{updatedAt ? humanTime(updatedAt) : '—'}</div>

        <div className="CppAdmin-cardList-actions">
          {profileUrl && (
            <a className="Button Button--icon" href={profileUrl} target="_blank" rel="noopener" title={viewLabel} aria-label={viewLabel}>
              <Icon name="fas fa-external-link-alt" />
            </a>
          )}
          <Button
            className="Button Button--icon Button--danger"
            icon="fas fa-trash-alt"
            title={deleteLabel}
            aria-label={deleteLabel}
            loading={this.deletingId === page.id()}
            disabled={this.deletingId === page.id()}
            onclick={() => this.deletePage(page)}
          />
        </div>
      </div>
    );
  }

  contentPreview(page: CustomProfilePage): string {
    const raw = (page.content() || '').replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    return raw.length > 120 ? `${raw.slice(0, 117)}…` : raw;
  }

  profileUrl(page: CustomProfilePage): string | null {
    const user = page.user();
    if (!user) return null;

    const baseUrl = (app.forum.attribute<string>('baseUrl') || '').replace(/\/+$/, '');
    const rawSlug = app.data.settings['huseyinfiliz-custom-profile-page.url_slug'] || 'customPage';
    const slug = rawSlug.replace(/^\/+|\/+$/g, '') || 'customPage';

    return `${baseUrl}/u/${encodeURIComponent(user.slug())}/${encodeURIComponent(slug)}`;
  }

  async deletePage(page: CustomProfilePage) {
    const user = page.user();
    const username = user
      ? user.displayName()
      : extractText(app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.unknown_user', { id: page.userId() }));

    const confirmed = await app.confirm({
      message: app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.delete_confirm', { username }),
      confirmText: app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.delete_button'),
      danger: true,
    });

    if (!confirmed) return;

    this.deletingId = page.id() || null;
    m.redraw();

    try {
      await page.delete();
      this.pages = this.pages.filter((item) => item.id() !== page.id());
      if (this.total !== null && this.total > 0) {
        this.total -= 1;
      }
      app.alerts.show({ type: 'success' }, app.translator.trans('huseyinfiliz-custom-profile-page.admin.pages.deleted_message'));
    } catch {
      // Request error alert is handled by app.request.
    } finally {
      this.deletingId = null;
      m.redraw();
    }
  }
}

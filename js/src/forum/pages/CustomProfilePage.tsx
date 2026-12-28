import UserPage from 'flarum/forum/components/UserPage';
import app from 'flarum/forum/app';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import Button from 'flarum/common/components/Button';
import extractText from 'flarum/common/utils/extractText';
import EditCustomPageModal from '../components/EditCustomPageModal';
import type CustomProfilePageModel from '../models/CustomProfilePage';
import type User from 'flarum/common/models/User';
import type Mithril from 'mithril';

export default class CustomProfilePage extends UserPage {
  loading: boolean = true;
  error: string | null = null;
  customPage: CustomProfilePageModel | null = null;
  permissionDenied: boolean = false;
  private mediaTimer: number | null = null;

  oninit(vnode: Mithril.Vnode) {
    super.oninit(vnode);

    this.loading = true;
    this.error = null;
    this.customPage = null;
    this.permissionDenied = false;

    this.loadUser(m.route.param('username'));
  }

  show(user: User) {
    super.show(user);
    this.loadCustomPage(user);
  }

  oncreate(vnode: Mithril.VnodeDOM) {
    super.oncreate(vnode);
    this.processMediaLinks();
  }

  onupdate(vnode: Mithril.VnodeDOM) {
    super.onupdate(vnode);
    this.processMediaLinks();
  }

  onremove(vnode: Mithril.VnodeDOM) {
    super.onremove(vnode);
    if (this.mediaTimer !== null) {
      window.clearTimeout(this.mediaTimer);
      this.mediaTimer = null;
    }
  }

  processMediaLinks() {
    const enableMediaEmbeds = app.forum?.attribute<boolean>('huseyinfiliz-custom-profile-page.enable_media_embeds');

    if (!enableMediaEmbeds) {
      return;
    }

    if (this.mediaTimer !== null) {
      window.clearTimeout(this.mediaTimer);
    }

    this.mediaTimer = window.setTimeout(() => {
      this.mediaTimer = null;
      const content = this.element?.querySelector('.CustomProfilePage-content');
      if (!content) return;

      const links = content.querySelectorAll<HTMLAnchorElement>('a[href*="youtube.com"], a[href*="youtu.be"]');

      links.forEach((link) => {
        if (link.classList.contains('media-processed')) return;

        const url = link.getAttribute('href');
        if (!url) return;

        let videoId: string | null = null;

        try {
          const parsed = new URL(url);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
          if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(parsed.hostname) && parsed.pathname === '/watch') {
            videoId = parsed.searchParams.get('v');
          } else if (parsed.hostname === 'youtu.be') {
            videoId = parsed.pathname.slice(1);
          }
        } catch {
          return;
        }

        if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
          const iframe = document.createElement('iframe');
          iframe.src = `https://www.youtube.com/embed/${videoId}`;
          iframe.width = '560';
          iframe.height = '315';
          iframe.style.border = '0';
          iframe.loading = 'lazy';
          iframe.title = 'YouTube video player';
          iframe.referrerPolicy = 'strict-origin-when-cross-origin';
          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
          iframe.allowFullscreen = true;
          iframe.style.maxWidth = '100%';
          iframe.style.marginTop = '10px';
          iframe.style.marginBottom = '10px';

          const parent = link.parentElement;
          if (parent) {
            parent.appendChild(iframe);
            link.classList.add('media-processed');
            link.style.display = 'none';
          }
        }
      });
    }, 100);
  }

  content() {
    if (this.loading) {
      return <LoadingIndicator />;
    }

    if (this.permissionDenied) {
      return (
        <div className="CustomProfilePage">
          <div className="Placeholder">
            <p>{app.translator.trans('huseyinfiliz-custom-profile-page.forum.errors.permission_denied')}</p>
          </div>
        </div>
      );
    }

    if (this.error) {
      return (
        <div className="CustomProfilePage">
          <div className="Placeholder">
            <p>{this.error}</p>
          </div>
        </div>
      );
    }

    const currentUser = app.session.user;

    if (!currentUser) {
      const contentHtml = this.customPage?.contentHtml() || '';

      return (
        <div className="CustomProfilePage">
          <div className="CustomProfilePage-content Post-body">{contentHtml ? m.trust(contentHtml) : this.renderEmpty(false)}</div>
        </div>
      );
    }

    const isModerator = app.forum?.attribute<boolean>('canModerateCustomPage');
    const isOwnPage = currentUser.id() === this.user?.id();
    const canEditOwn = app.forum?.attribute<boolean>('canEditOwnCustomPage');

    const canEdit = !!(isModerator || (isOwnPage && canEditOwn));

    const contentHtml = this.customPage?.contentHtml() || '';

    return (
      <div className="CustomProfilePage">
        <div className="CustomProfilePage-header">
          {canEdit && (
            <Button
              className="Button Button--primary"
              icon="fas fa-edit"
              onclick={() => {
                if (!this.user) return;
                app.modal.show(EditCustomPageModal, {
                  user: this.user,
                  customPage: this.customPage,
                  onSave: (page: CustomProfilePageModel) => {
                    this.customPage = page;
                    m.redraw();
                  },
                });
              }}
            >
              {app.translator.trans('huseyinfiliz-custom-profile-page.forum.profile_tab.edit_button')}
            </Button>
          )}
        </div>
        <div className="CustomProfilePage-content Post-body">{contentHtml ? m.trust(contentHtml) : this.renderEmpty(isOwnPage && !!canEditOwn)}</div>
      </div>
    );
  }

  loadCustomPage(user: User | null = this.user) {
    if (!user) {
      this.loading = false;
      return;
    }

    const canView = !!(
      app.forum?.attribute<boolean>('canViewCustomPage') ||
      app.forum?.attribute<boolean>('canModerateCustomPage') ||
      (app.session.user?.id() === user.id() && app.forum?.attribute<boolean>('canEditOwnCustomPage'))
    );

    if (!canView) {
      this.permissionDenied = true;
      this.loading = false;
      this.customPage = null;
      m.redraw();
      return;
    }

    this.loading = true;
    this.error = null;
    this.permissionDenied = false;
    this.customPage = null;

    const requestedUserId = user.id();

    app.store
      .find<CustomProfilePageModel[]>(
        'custom-profile-pages',
        {
          filter: { user: user.id() },
          page: { limit: 1, total: 0 },
        },
        undefined,
        { errorHandler: () => {} }
      )
      .then((pages) => {
        if (this.user?.id() !== requestedUserId) return;
        this.customPage = pages[0] ?? null;
      })
      .catch((error: any) => {
        if (this.user?.id() !== requestedUserId) return;
        if (error?.status === 403) {
          this.permissionDenied = true;
        } else if (error?.status === 404) {
          this.customPage = null;
        } else {
          this.error = extractText(app.translator.trans('huseyinfiliz-custom-profile-page.forum.errors.load_failed'));
        }
      })
      .finally(() => {
        if (this.user?.id() !== requestedUserId) return;
        this.loading = false;
        m.redraw();
      });
  }

  renderEmpty(canEdit: boolean) {
    return (
      <div className="Placeholder">
        <p>
          {canEdit
            ? app.translator.trans('huseyinfiliz-custom-profile-page.forum.profile_tab.empty_own')
            : app.translator.trans('huseyinfiliz-custom-profile-page.forum.profile_tab.empty_other')}
        </p>
      </div>
    );
  }
}

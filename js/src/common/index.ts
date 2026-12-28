import app from 'flarum/common/app';
import CustomProfilePage from './models/CustomProfilePage';

app.initializers.add(
  'huseyinfiliz/custom-profile-page-common',
  () => {
    app.store.models['custom-profile-pages'] = CustomProfilePage;
  },
  20
);

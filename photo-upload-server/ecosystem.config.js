module.exports = {
  apps: [
    {
      name: 'photo-upload-server',
      script: './dist/main.js',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};

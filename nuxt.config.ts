export default defineNuxtConfig({
  compatibilityDate: '2025-04-22',
  modules: ['@nuxtjs/tailwindcss'],
  ssr: false,

  app: {
    head: {
      title: 'GFX Running',
      link: [
        {
          rel: 'preconnect',
          href: 'https://fonts.googleapis.com',
        },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Roboto:wght@400;700&display=swap',
        },
      ],
    },
  },


})

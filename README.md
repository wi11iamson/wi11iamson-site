# Jordan Wi11iamson — Personal Resume Site

> Live at **[jordan.wi11iamson.com](https://jordan.wi11iamson.com)**

A custom static resume website built with vanilla HTML, CSS, and JavaScript, deployed via GitHub Pages.

## Pages

| Page | File | Description |
|------|------|-------------|
| Home | `index.html` | Hero, stats, interactive career chat |
| Experience | `experience.html` | Filterable career timeline |
| Skills | `skills.html` | Animated skill bars + tech cloud |
| Contact | `contact.html` | Contact form + links |

## Features

- **Interactive Career Chat** — visitors can ask questions about experience, skills, location, and availability
- **Animated Timeline** — filterable by IC / Leadership / Startup roles
- **Skill Bar Animations** — bars animate in as they scroll into view
- **Counter Animations** — stats count up on first view
- **Google Analytics (GA4)** — page views and custom events tracked

## Setup

### Google Analytics

Replace `G-XXXXXXXXXX` with your actual **GA4 Measurement ID** in all four HTML files:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

Get your Measurement ID from [Google Analytics](https://analytics.google.com) → Admin → Data Streams → Web → Measurement ID.

### Contact Form

The contact form uses [Formspree](https://formspree.io). Replace the form `action` in `contact.html`:

```html
<form action="https://formspree.io/f/YOUR_FORM_ID" ...>
```

### Updating Resume PDF

Drop your PDF at `assets/jordan-wi11iamson-resume.pdf` to enable the download link on the Contact page.

## Deployment

Pushes to `main` are auto-deployed by GitHub Pages. The CNAME is already set to `jordan.wi11iamson.com`.

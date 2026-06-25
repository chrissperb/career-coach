# ManilaCard

The Prep Package landing card — a manila folder with a tab and an inner document that peeks out and **slides up on hover**, an envelope badge, and the distressed "Special Delivery" stamp. The entry point to the interview-dossier flow.

```jsx
<ManilaCard onClick={openPrepPackage} />
<ManilaCard title="Prep Package" subtitle="Add who you’re meeting and get a tailored game plan." onClick={open} />
```

- Composes `StampLabel`. Self-contained manila envelope SVG inside.
- Sized to `max-width: 560px`; drop it into the Interview Prep main panel.
- The whole card is a button — give it an `onClick`.

# CoachLamp — "The Coach's Lamp"

The **precious** floating genie menu: a brass oil-lamp pinned to the right edge that "uncorks" into a radial weapon-wheel of control pucks on hover/click. It bobs gently, breathes an amber glow, and the pucks fan across a quarter-arc with staggered settle easing. This is a hallmark element — **keep it intact**; it houses the global controls (theme, language, companion, tour, sign-in/sync, settings) so the header can give prime space to the job picker.

```jsx
<CoachLamp items={[
  { key:'sync',      label:'Sign in to sync', icon:<Icon name="user" size={18}/>, tint:'#d4a56a' },
  { key:'tour',      label:'Take a tour',      icon:<Icon name="help-circle" size={18}/> },
  { key:'companion', label:'Companion',        icon:<Icon name="compass" size={18}/>, active:true },
  { key:'theme',     label:'Light mode',       icon:<Icon name="sun" size={18}/> },
  { key:'lang',      label:'Português',        flag:'🇧🇷' },
  { key:'settings',  label:'Settings',         icon:<Icon name="settings" size={18}/>, badge:'Pro' },
]} />
```

- **items** fan bottom→top; mark on-states with `active`, add a corner `badge` (e.g. "Pro"), use `flag` for the language toggle.
- Default `fixed` pins it to the viewport's right edge. For a contained demo set `fixed={false}` inside a `position:relative` parent.
- Hovering a puck reveals its label ribbon to the left. Esc / click-outside furls the wheel.

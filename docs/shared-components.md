# The shell's classes

Every screen of the app outside the play areas is built from the `ui-*` classes in
`src/index.css` and the token colours (`bg-paper`, `bg-surface`, `text-ink`, `text-muted`,
`border-rule`, and `ok`, `bad`, `star`, `heart` for states only), never Tailwind's palette, so
`khe-design-lint` stays at 0 for the shell ([ADR 0009](decisions/0009-nupukas-one-lit-shell.md)):

```tsx
<AppModal labelledBy="title">
  {/* ui-float over ui-scrim */}
  <AppModalHeader title="Pood" titleId="title" closeLabel="Sulge" onClose={onClose} />
  <ul>
    <li className="ui-row flex items-center gap-3 py-3">
      <Thing name="star-gold" size={24} />
      <span className="flex-1 font-bold">Tähed</span>
    </li>
  </ul>
  <h3 className="ui-heading">Teemad</h3>
  <p className="ui-label">Kokku teenitud</p>
  <button className="ui-btn ui-btn-primary">Osta</button>
  <button className="ui-btn">Tühista</button>
</AppModal>
```

One `ui-btn-primary` (the sun) per view; `ui-btn-bad` for deleting; `ui-icon-btn` for a round icon
button; `ui-pill` for what lies over a scene. What a child presses in a game, on home or at a
round's end is a `SignButton` (`src/components/shared/Sign.tsx`): play, next, again, home or pause,
with its words in `label` for a screen reader, `main` on the one to press next. A place to go to from
home or the map is a `Way`: a round picture with its name under it. An emoji in
content is shown with `Picture` or `PictureText`, never as a character. A game's help is `PaidHintButtons`,
the one lamp: the stage makes it call a child who is stuck, so nothing else in a game pulses.

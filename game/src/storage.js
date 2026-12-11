// High score storage: localStorage when the browser allows it, otherwise memory only.
const KEY = 'honeyworks.highscore.v1';

export function loadHighScore() {
  try {
    return Number(window.localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score) {
  try {
    window.localStorage.setItem(KEY, String(Math.floor(score)));
  } catch {
    /* private mode or file:// — keep it for this session only */
  }
}

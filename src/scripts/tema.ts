export function iniciarTema() {
  const raiz = document.documentElement;
  const boton = document.querySelector<HTMLButtonElement>('.tema');
  if (!boton) return;

  const rotular = () => {
    boton.setAttribute('aria-label', raiz.dataset.tema === 'oscuro' ? 'Switch to light theme' : 'Switch to dark theme');
  };

  boton.addEventListener('click', () => {
    raiz.dataset.tema = raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch { /* navegación privada */ }
    rotular();
  });

  // Mientras nadie elija, seguimos al sistema.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    try { if (localStorage.getItem('tema')) return; } catch { /* navegación privada */ }
    raiz.dataset.tema = e.matches ? 'oscuro' : 'claro';
    rotular();
  });

  rotular();
}

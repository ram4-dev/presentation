"""Compone los temas del reproductor. Todo es síntesis: no hay samples de nadie.

Uso: python musica.py CARPETA [TEMA…]   (necesita numpy y scipy; deja un .wav por tema)
"""
import sys
from multiprocessing import Pool

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
azar = np.random.default_rng(4)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
filtro = lambda x, f, tipo='low', orden=2: sosfilt(butter(orden, f, tipo, fs=SR, output='sos'), x, axis=0)


def tiempo(dura): return np.arange(int(dura * SR)) / SR


def sobre(n, ataque, caida, sosten, suelta):
    """ADSR en segundos; la suelta va después de la nota."""
    t = np.arange(n) / SR
    total = n / SR
    e = np.minimum(1, t / ataque) * (sosten + (1 - sosten) * np.exp(-np.maximum(0, t - ataque) / caida))
    return e * np.clip((total - t) / suelta, 0, 1) ** 1.5


def sierra(f, t, brillo=5000):
    """Aditiva: no tiene alias y el brillo se elige por nota."""
    x = np.zeros_like(t)
    for k in range(1, int(min(brillo * 2.5, 16000) / f) + 1):
        x += np.sin(2 * np.pi * f * k * t + k * 0.7) / k / (1 + (f * k / brillo) ** 4)
    return x * 0.6


def rhodes(m, dura, vel=1.0):
    t, f = tiempo(dura + 0.5), hz(m)
    mod = np.sin(2 * np.pi * f * t) * 1.5 * vel * np.exp(-t / 0.7)
    campanita = np.sin(2 * np.pi * f * 14 * t) * 0.05 * vel * np.exp(-t / 0.09) * (f < 700)
    x = np.sin(2 * np.pi * f * t + mod) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.4) + campanita
    return x * sobre(len(t), 0.004, 1.3, 0.12, 0.45) * vel


def piano(m, dura, vel=0.6):
    """Piano con fieltro: cada armónico se apaga a su tiempo y las dos cuerdas laten entre sí."""
    f, t = hz(m), tiempo(dura + 0.7)
    largo = 5.5 * 2 ** ((55 - m) / 20)
    x = np.zeros((len(t), 2))
    for k in range(1, 15):
        fk = f * k * np.sqrt(1 + 0.00035 * 2 ** ((m - 60) / 14) * k * k)
        if fk > 7000: break
        fuerza = abs(np.sin(np.pi * k * 0.12)) / k ** 1.15 / (1 + (fk / (700 + 1900 * vel)) ** 2)
        cae = largo / (1 + 0.32 * (k - 1))
        e = 0.72 * np.exp(-t / (cae * 0.3)) + 0.28 * np.exp(-t / (cae * 1.5))
        for c, d in enumerate((-0.35, 0.4)):
            onda = np.sin(2 * np.pi * fk * 2 ** (d / 1200) * t + azar.uniform(0, 0.6))
            x += np.outer(onda * e * fuerza, (0.75, 0.45) if c == 0 else (0.45, 0.75))
    golpe = filtro(azar.standard_normal(len(t)), [140, 1100], 'band') * np.exp(-t / 0.016) * 0.05
    ataque = np.clip(t / 0.006, 0, 1) * np.clip((dura + 0.7 - t) / 0.7, 0, 1) ** 1.6
    return (x + golpe[:, None]) * ataque[:, None] * vel


def silbido(m, dura, desde=None):
    t = tiempo(dura + 0.12)
    nota = m + (0 if desde is None else (desde - m) * np.exp(-t / 0.028))
    nota = nota + 0.16 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.16) / 0.25, 0, 1)
    fase = 2 * np.pi * np.cumsum(hz(nota)) / SR
    aire = filtro(azar.standard_normal(len(t)), [hz(m) * 0.8, hz(m) * 1.3], 'band') * 0.12
    return (np.sin(fase) + 0.09 * np.sin(2 * fase) + aire) * sobre(len(t), 0.035, 0.6, 0.75, 0.11)


def bajo(m, dura, filo=0.25):
    t, f = tiempo(dura + 0.06), hz(m)
    x = np.sin(2 * np.pi * f * t) + filo * np.sin(4 * np.pi * f * t) + filo * 0.5 * np.sin(6 * np.pi * f * t)
    return np.tanh(x * 1.3) * sobre(len(t), 0.006, 0.5, 0.6, 0.06)


def bombo(grave=47, golpe=1.0):
    t = tiempo(0.4)
    fase = 2 * np.pi * np.cumsum(grave + 95 * np.exp(-t / 0.028)) / SR
    return np.tanh(np.sin(fase) * 1.6) * np.exp(-t / 0.13) * np.clip(t / 0.001, 0, 1) + golpe * 0.12 * filtro(azar.standard_normal(len(t)), 2500) * np.exp(-t / 0.004)


def caja(seco=0.09):
    t = tiempo(0.3)
    ruido = filtro(azar.standard_normal(len(t)), [900, 6500], 'band')
    return ruido * np.exp(-t / seco) * 0.8 + 0.5 * np.sin(2 * np.pi * 188 * t) * np.exp(-t / 0.05)


def palma():
    t = tiempo(0.3)
    golpes = sum(np.where(t >= d, np.exp(-(t - d) / 0.008), 0) for d in (0, 0.011, 0.023)) + np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.085), 0)
    return filtro(azar.standard_normal(len(t)), [1000, 5200], 'band') * golpes * 0.7


def platillo(cola=0.03):
    t = tiempo(cola * 6)
    return filtro(azar.standard_normal(len(t)), 7500, 'high') * np.exp(-t / cola) * 0.5


class Pista:
    """Un canal estéreo donde se van apoyando sonidos."""
    def __init__(self, segundos): self.x = np.zeros((int(segundos * SR), 2))

    def poner(self, sonido, cuando, vol=1.0, pan=0.0):
        i = max(0, int(cuando * SR))
        s = sonido[:max(0, len(self.x) - i)]
        a = (pan + 1) * np.pi / 4
        lados = np.array((np.cos(a), np.sin(a)))
        self.x[i:i + len(s)] += (s * lados if s.ndim == 2 else np.outer(s, lados)) * vol * 1.414
        return self


def sala(x, largo=1.8, brillo=4500, previo=0.018):
    """Reverberación: ruido que se apaga, distinto en cada oído."""
    t = tiempo(largo * 1.4)
    ir = filtro(azar.standard_normal((len(t), 2)), brillo) * np.exp(-t / (largo / 4.6))[:, None]
    ir = filtro(ir, 180, 'high')
    ir = np.vstack([np.zeros((int(previo * SR), 2)), ir / np.sqrt((ir ** 2).sum(0))])
    return np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)


def eco(x, cada, vueltas=4, baja=0.45):
    y = np.zeros_like(x)
    for k in range(1, vueltas + 1):
        d = int(cada * k * SR)
        y[d:] += (x[:-d] if k % 2 else x[:-d, ::-1]) * baja ** k
    return filtro(y, 3500)


def bombeo(n, golpes, hondo=0.6, vuelve=0.16):
    """El resto baja un poco con cada bombo."""
    g, t = np.ones(n), np.arange(int(0.6 * SR)) / SR
    for c in golpes:
        i = int(c * SR)
        s = 1 - hondo * np.exp(-t / vuelve) * np.clip(t / 0.004, 0, 1)
        g[i:i + len(s)] = np.minimum(g[i:i + len(s)], s[:max(0, n - i)])
    return g[:, None]


def cerrar(x, entra=0.01, sale=3.0, grave=1.0, brillo=0.0):
    n = len(x); t = np.arange(n) / SR
    x = filtro(x, 32, 'high')
    bajos = filtro(x, 160)
    x = x - (1 - grave) * bajos + brillo * filtro(x, 1400, 'high')
    x = np.tanh(x / np.percentile(np.abs(x), 99.7) * 0.85)
    return x * (np.clip(t / entra, 0, 1) * np.clip((n / SR - t) / sale, 0, 1) ** 1.3)[:, None] * 0.85


def alba():
    """First light: piano solo, en tres. Un vals lento en mi bemol que se abre a la mitad y se vuelve a cerrar."""
    P = 60 / 74
    Eb, BbD, Cm, Gm = ([58, 62, 67], 39), ([58, 62, 65], 38), ([58, 63, 67], 36), ([58, 62, 65], 43)
    Ab, EbG, Fm, Sus = ([60, 63, 67], 44), ([58, 63, 67], 43), ([60, 63, 68], 41), ([60, 63, 65], 46)
    A = [Eb, BbD, Cm, Gm, Ab, EbG, Fm, Sus]
    B = [Ab, ([58, 62, 65], 44), Gm, ([58, 62, 63], 36), ([56, 60, 63], 41), ([59, 63, 65], 44), ([58, 63, 67], 46), ([60, 63, 68], 46)]
    forma = [Ab, EbG, Fm, Sus] + A + A + B + A[:6] + [([60, 63, 65], 41), ([59, 63, 65], 44), Eb]
    una = [(0, 2, 70), (2, 1, 74), (3, 2, 77), (5, 1, 74), (6, 1.5, 75), (7.5, .5, 74), (8, 1, 70), (9, 2.6, 74), (12, 1.5, 72), (13.5, .5, 70), (14, 1, 67), (15, 2.6, 70)]
    abre, cierra = [(18, 1, 68), (19, 1, 72), (20, 1, 75), (21, 2.6, 77)], [(18, 1.5, 68), (19.5, .5, 70), (20, 1, 72), (21, 2.6, 65)]
    medio = [(0, 2, 79), (2, 1, 75), (3, 2, 77), (5, 1, 74), (6, 1, 74), (7, .5, 77), (7.5, 1.5, 82), (9, 2.6, 79), (12, 1.5, 80), (13.5, .5, 79), (14, 1, 75), (15, 2, 77), (17, 1, 71), (18, 1, 70), (19, 1, 75), (20, 1, 79), (21, 2.8, 77)]
    final = [(0, 2, 70), (2, 1, 74), (3, 2.6, 77), (6, 2, 75), (8, 1, 70), (9, 2.6, 74), (12, 1.5, 72), (13.5, .5, 70), (14, 1, 67), (15, 2.6, 70), (18, 1, 72), (19, 2, 68), (21, 1, 71), (22, 2, 65), (24, 5, 67)]
    # Respira: cada ocho compases afloja un poco, y al final más.
    pulsos, t0 = [0.0], 0.0
    for c in range(len(forma) + 1):
        lento = 1 + (0.05 if (c - 4) % 8 == 7 else 0) + (0.1 * max(0, c - len(forma) + 4))
        for b in range(3): t0 += P * lento; pulsos.append(t0)
    s = lambda c, b=0.0: float(np.interp(c * 3 + b, np.arange(len(pulsos)), pulsos))
    fin = s(len(forma)) + 6.5
    izquierda, derecha, colchon, campana = (Pista(fin) for _ in range(4))
    for c, (voces, raiz) in enumerate(forma):
        ultimo, lleno = c == len(forma) - 1, 20 <= c < 28
        suena = 6.0 if ultimo else 3 * P * 1.08
        izquierda.poner(piano(raiz, suena, 0.62 if lleno else 0.52), s(c) + azar.uniform(0, 0.01), 0.62, -0.28)
        if ultimo: izquierda.poner(piano(raiz - 12, suena, 0.5), s(c), 0.5, -0.3)
        patron = [(1, 0), (1.5, 1), (2, 2), (2.5, 1)] if lleno else [(1, 0), (2, 1)] if c < 4 else [(1, 0), (1.5, 1), (2, 2)]
        for b, k in patron:
            izquierda.poner(piano(voces[k], suena - b * P, azar.uniform(0.3, 0.38)), s(c, b) + azar.uniform(0, 0.018), 0.5, -0.12 + 0.1 * k)
        if c >= 12:
            dura = 3 * P + 2.2
            t = tiempo(dura)
            e = np.clip(t / 1.5, 0, 1) ** 1.5 * np.clip((dura - t) / 2.0, 0, 1) ** 1.5
            for k, m in enumerate([raiz + 12] + voces):
                for d, pan in ((-0.06, -0.7), (0.06, 0.7)):
                    colchon.poner(sierra(hz(m + d), t, 700) * e, s(c), 0.05 if lleno else 0.032, pan * (0.5 + 0.12 * k))
    for base, notas, vel in ((4, una + abre, 0.55), (12, una + cierra, 0.6), (20, medio, 0.72), (28, final, 0.5)):
        for b, d, m in notas:
            v = vel * azar.uniform(0.92, 1.04) * (1.06 if b % 3 == 0 else 0.94)
            cuando = s(base, b) + azar.uniform(0.004, 0.022)
            derecha.poner(piano(m, d * P * 1.25, v), cuando, 0.95, 0.14)
            if base == 20 and d >= 1.5: derecha.poner(piano(m - 12, d * P * 1.2, v * 0.55), cuando + 0.012, 0.8, 0.05)
            if base >= 20 and b % 3 == 0:
                tt = tiempo(3.0)
                campana.poner(np.sin(2 * np.pi * hz(m + 12) * tt) * np.exp(-tt / 0.8) * np.clip(tt / 0.02, 0, 1), cuando, 0.035, -0.4 if b % 2 else 0.4)
    teclas = izquierda.x + derecha.x
    todo = teclas + 0.42 * sala(teclas, 2.6, 4200) + filtro(colchon.x, 1800) + 0.6 * sala(colchon.x, 3.5, 2400) + campana.x + 0.9 * sala(campana.x, 3.5, 5000)
    # Cinta: un vaivén mínimo de afinación y un soplido que apenas se oye.
    n = len(todo); t = np.arange(n)
    corrida = t + SR * (0.0007 * np.sin(2 * np.pi * 0.43 * t / SR) + 0.0001 * np.sin(2 * np.pi * 3.1 * t / SR))
    todo = np.stack([np.interp(corrida, t, todo[:, c]) for c in (0, 1)], 1)
    todo += filtro(azar.standard_normal((n, 2)), [400, 5000], 'band') * 0.0018
    return cerrar(todo, 0.02, 5.0, 0.8, 0.35)


def paseo():
    """Morning walk: lo-fi, 80 bpm, con swing y alguien que silba."""
    P, COMPASES = 60 / 80, 28
    fin = COMPASES * 4 * P + 4
    A = [([53, 57, 58, 62], 43), ([52, 57, 58, 62], 36), ([52, 55, 57, 60], 41), ([53, 57, 60, 64], 38)]
    B = [([53, 57, 60, 62], 46), ([55, 60, 64], 45), ([53, 57, 58, 62], 43), ([53, 58, 62], 36)]
    forma = A + A + A + B + B + A + A
    teclas, graves, golpes, canto = (Pista(fin) for _ in range(4))
    swing = lambda b: b + (0.09 if round(b * 2) % 2 and abs(b * 2 - round(b * 2)) < 1e-6 else 0)
    s = lambda c, b: (c * 4 + swing(b)) * P
    bombos = []
    for c, (voces, raiz) in enumerate(forma):
        for cuando, dura, vel in ((0, 2.3, 0.85), (2.5, 1.2, 0.55)):
            for k, m in enumerate(voces):
                teclas.poner(rhodes(m, dura * P, vel * azar.uniform(0.85, 1)), s(c, cuando) + k * 0.013 + azar.uniform(0, 0.008), 0.2, -0.35 + 0.23 * k)
        if c < 4: continue
        sigue = forma[(c + 1) % len(forma)][1]
        paso = sigue + (1 if sigue < raiz else -1) * (2 if abs(sigue - raiz) > 2 else 1)
        for cuando, dura, m in ((0, 1.4, raiz), (1.5, 0.45, raiz), (2.5, 0.9, raiz + (7 if raiz < 41 else -5)), (3.5, 0.4, paso)):
            graves.poner(bajo(m, dura * P), s(c, cuando), 0.5)
        if c >= 26: continue
        for b in ((0, 1.5, 2.5) if c % 2 else (0, 2.5)):
            golpes.poner(bombo(), s(c, b), 0.85); bombos.append(s(c, b))
        for b in (1, 3): golpes.poner(caja(), s(c, b) + 0.012, 0.34, 0.05)
        if c % 4 == 3: golpes.poner(caja(0.04), s(c, 3.5), 0.13, 0.1)
        for h in range(8): golpes.poner(platillo(0.09 if h == 7 and c % 2 else 0.028), s(c, h / 2), (0.24 if h % 2 else 0.15) * azar.uniform(0.75, 1), 0.3)
    frase = [(0.5, .5, 69), (1, 1, 72), (2, .5, 74), (2.5, 1.7, 77), (4.5, .5, 74), (5, 1, 72), (6, 1.7, 69), (8.5, .5, 67), (9, 1, 69), (10, .5, 72), (10.5, 1.7, 76)]
    baja, sube = [(12.5, .5, 74), (13, .5, 72), (13.5, 2, 69)], [(12.5, .5, 72), (13, 1, 74), (14, 1.8, 77)]
    puente = [(0, 2.6, 74), (3, .9, 72), (4, 2.6, 72), (7, .9, 69), (8, 1.5, 70), (9.5, .5, 72), (10, 1.8, 74), (12, 1.4, 72), (13.5, .5, 70), (14, 1.7, 67)]
    for base, notas in ((8, frase + sube), (12, puente), (16, puente), (20, frase + baja), (24, frase + baja)):
        previa = None
        for b, d, m in notas:
            canto.poner(silbido(m, d * P * 0.92, previa), s(base, b), 0.2 if base != 24 else 0.16, 0.12); previa = m
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.6 * np.arange(len(teclas.x)) / SR)[:, None] * [1, -1]
    t = filtro(teclas.x * trem, 3800)
    cama = t + 0.22 * sala(t, 1.5, 3000) + filtro(graves.x, 900)
    cama *= bombeo(len(cama), bombos, 0.32, 0.12)
    canto.x = canto.x + 0.3 * eco(canto.x, 0.75 * P, 3, 0.4) + 0.35 * sala(canto.x, 2.0)
    crujido = np.zeros(len(cama)); i = azar.integers(0, len(cama), int(fin * 9)); crujido[i] = azar.uniform(-1, 1, len(i)) ** 3
    disco = filtro(crujido, [900, 6000], 'band') * 0.5 + filtro(azar.standard_normal(len(cama)), [300, 5000], 'band') * 0.0035
    return cerrar(cama + filtro(golpes.x, 8500) + 0.08 * sala(golpes.x, 0.6) + canto.x + disco[:, None], 0.02, 3.5, 0.6, 1.6)


def tajo():
    """One clean cut: synth, 118 bpm. Todo se tensa hasta el corte y ahí entra la melodía."""
    P, COMPASES, CORTE = 60 / 118, 40, 16
    fin = COMPASES * 4 * P + 3
    A = [([57, 60, 64, 71], 33), ([57, 60, 64, 65], 29), ([55, 60, 64, 67], 36), ([55, 59, 62, 67], 31)]
    s = lambda c, b=0.0: (c * 4 + b) * P
    colchon, arpegio, graves, golpes, guia, aire = (Pista(fin) for _ in range(6))
    bombos = []
    for c in range(COMPASES):
        voces, raiz = A[c % 4]
        lleno = CORTE <= c < 38
        for k, m in enumerate(voces):
            t = tiempo(4 * P + 0.3)
            for d, pan in ((-0.09, -0.6), (0.08, 0.6)):
                colchon.poner(sierra(hz(m + d), t, 700 + 1500 * min(1, c / CORTE)) * sobre(len(t), 0.12, 2, 0.8, 0.35), s(c), 0.075, pan * (1 if k % 2 else 0.6))
        brillo = 700 + 3800 * min(1, c / CORTE) ** 1.6 if c < CORTE else 3600
        escala = [voces[0], voces[1], voces[2], voces[3], voces[2] + 12, voces[1] + 12]
        if c < 38:
            for k in range(16):
                m = escala[(k * 5 + c) % 6 if k % 4 else (k // 4) % 6] + 12
                t = tiempo(0.28)
                arpegio.poner(sierra(hz(m), t, brillo) * np.exp(-t / 0.085) * np.clip(t / 0.002, 0, 1), s(c, k / 4), 0.15 * (1 if k % 4 == 0 else 0.7), 0.5 * np.sin(k * 1.9))
        if c >= 4 and c != CORTE - 1:
            for k in range(8):
                m = raiz + (12 if k % 2 else 0)
                t = tiempo(0.44 * P + 0.05)
                x = 0.6 * sierra(hz(m), t, 520 if c < CORTE else 900) + 0.7 * np.sin(2 * np.pi * hz(raiz + (0 if raiz > 32 else 12)) * t)
                graves.poner(np.tanh(x * 1.4) * sobre(len(t), 0.004, 0.2, 0.55, 0.05), s(c, k / 2), 0.34)
        if (8 <= c < CORTE - 1) or lleno:
            for b in range(4): golpes.poner(bombo(50, 1.3), s(c, b), 0.95); bombos.append(s(c, b))
            for b in range(4): golpes.poner(platillo(0.05), s(c, b + 0.5), 0.3, 0.2)
        if lleno:
            for b in (1, 3): golpes.poner(palma(), s(c, b), 0.42)
            for k in range(16): golpes.poner(platillo(0.018), s(c, k / 4), 0.11 * azar.uniform(0.6, 1), -0.25)
    # La subida, el silencio y el corte.
    t = tiempo(4 * 4 * P); ruido = azar.standard_normal(len(t))
    barre = sum(filtro(ruido, [f, f * 1.7], 'band') * np.clip(1 - np.abs(t / t[-1] * 5 - k), 0, 1) for k, f in enumerate((400, 800, 1600, 3200, 6000, 9000)))
    aire.poner(barre * (t / t[-1]) ** 2, s(CORTE - 4), 0.5)
    for k in range(16): golpes.poner(caja(0.05), s(CORTE - 1, k / 4), 0.06 + 0.02 * k)
    t = tiempo(2.4)
    aire.poner(filtro(azar.standard_normal(len(t)), 5000, 'high') * np.exp(-t / 0.5), s(CORTE), 0.45, -0.2)
    aire.poner(np.sin(2 * np.pi * np.cumsum(30 + 60 * np.exp(-t / 0.25)) / SR) * np.exp(-t / 0.6), s(CORTE), 0.7)
    frase = [(0, 1.5, 76), (1.5, .5, 74), (2, 1, 72), (3, 1, 69), (4, 1.5, 72), (5.5, .5, 74), (6, 1.9, 72), (8, 1.5, 79), (9.5, .5, 76), (10, 1, 74), (11, 1, 72)]
    finales = ([(12, 1.5, 74), (13.5, .5, 71), (14, 1.9, 67)], [(12, 1, 74), (13, 1, 76), (14, 1.9, 79)])
    for vuelta, base in enumerate(range(CORTE, 36, 4)):
        for b, d, m in frase + finales[vuelta % 2]:
            t = tiempo(d * P * 0.95 + 0.08)
            vib = 0.12 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.2) / 0.3, 0, 1)
            fase = np.cumsum(hz(m + vib)) / SR
            x = sum(np.sin(2 * np.pi * k * fase) / k / (1 + (hz(m) * k / 3200) ** 4) for k in range(1, 14, 2)) + 0.3 * np.sin(4 * np.pi * fase)
            guia.poner(x * sobre(len(t), 0.01, 0.5, 0.65, 0.09), s(base, b), 0.2)
    cama = colchon.x + 0.35 * sala(colchon.x, 2.2) + arpegio.x + 0.4 * eco(arpegio.x, 0.75 * P, 4, 0.5) + graves.x
    g = guia.x + 0.4 * eco(guia.x, 0.75 * P, 4, 0.5) + 0.25 * sala(guia.x, 2.0)
    todo = (cama + 0.5 * g) * bombeo(len(cama), bombos, 0.55, 0.13) + 0.5 * g + golpes.x + 0.1 * sala(golpes.x, 0.8) + aire.x + 0.3 * sala(aire.x, 2.5)
    return cerrar(todo, 0.05, 3, 0.62, 0.9)


def sueno():
    """Asleep at 4 AM: ambiente. Campanas sueltas y una respiración de perro dormido."""
    ACORDES = [([53, 57, 60, 64, 67], 41), ([52, 55, 59, 60, 67], 40), ([53, 57, 60, 62, 64], 38), ([53, 57, 58, 62, 65], 34), ([53, 57, 60, 64, 67], 41), ([55, 57, 60, 64], 45), ([53, 57, 58, 60, 62], 43), ([53, 55, 58, 62], 36), ([53, 57, 58, 62, 65], 34), ([53, 57, 60, 64, 67], 41)]
    CADA = 8.0
    fin = len(ACORDES) * CADA + 7
    colchon, hondo, campanas = (Pista(fin) for _ in range(3))
    for c, (voces, raiz) in enumerate(ACORDES):
        dura = CADA + 3.5
        t = tiempo(dura)
        e = np.clip(t / 2.8, 0, 1) ** 1.4 * np.clip((dura - t) / 3.4, 0, 1) ** 1.4
        for k, m in enumerate(voces):
            for d, pan in ((-0.05, -0.7), (0.05, 0.7)):
                lento = 1 + 0.18 * np.sin(2 * np.pi * (0.11 + 0.03 * k) * t + k)
                colchon.poner((sierra(hz(m + d), t, 620) * 0.6 + np.sin(2 * np.pi * hz(m + d) * t)) * e * lento, c * CADA, 0.07, pan * (0.4 + 0.12 * k))
        hondo.poner(np.sin(2 * np.pi * hz(raiz) * t) * e + 0.2 * np.sin(4 * np.pi * hz(raiz) * t) * e, c * CADA, 0.2)
        # Solo notas del acorde o de la pentatónica, y con aire entre medio.
        notas = [m + 24 for m in voces if (m % 12) in (0, 2, 5, 7, 9)]
        for b in (1.0, 2.5, 3.0, 5.0, 6.5) if c % 2 else (0.5, 3.5, 4.0, 6.0):
            m = notas[int(azar.integers(len(notas)))]
            tt = tiempo(3.2)
            x = np.sin(2 * np.pi * hz(m) * tt + 0.9 * np.sin(2 * np.pi * hz(m) * 3.01 * tt) * np.exp(-tt / 0.25)) * np.exp(-tt / 0.75) * np.clip(tt / 0.003, 0, 1)
            campanas.poner(x, c * CADA + b + azar.uniform(-0.04, 0.04), 0.1 * azar.uniform(0.6, 1), azar.uniform(-0.6, 0.6))
    n = len(colchon.x); t = np.arange(n) / SR
    ritmo = (t % 4.2) / 4.2
    aliento = np.where(ritmo < 0.36, np.sin(np.pi * ritmo / 0.36), np.where(ritmo < 0.48, 0, np.sin(np.pi * (ritmo - 0.48) / 0.52) * 0.7)) ** 2
    aire = filtro(azar.standard_normal(n), [260, 900], 'band') * aliento * 0.03
    camp = campanas.x + 0.5 * eco(campanas.x, 0.66, 5, 0.55)
    return cerrar(filtro(colchon.x, [170, 2600], 'band', 1) + 0.7 * sala(colchon.x, 4.0, 2600) + hondo.x + camp * 1.5 + 1.8 * sala(camp, 4.5, 5000) + aire[:, None], 1.5, 6, 0.6, 2.2)


TEMAS = {'first-light': alba, 'morning-walk': paseo, 'one-clean-cut': tajo, 'asleep-at-4-am': sueno}


def grabar(nombre):
    global azar
    azar = np.random.default_rng(4)  # cada tema sale siempre igual, se graben los que se graben
    x = TEMAS[nombre]()
    wavfile.write(f'{sys.argv[1]}/{nombre}.wav', SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    return f'{nombre} {len(x) / SR:.1f}s'


if __name__ == '__main__':
    with Pool(3) as p: print(*p.map(grabar, sys.argv[2:] or TEMAS, chunksize=1), sep='\n')

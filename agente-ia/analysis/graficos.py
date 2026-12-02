"""Figuras del informe (matplotlib, backend sin pantalla).

Cada figura se genera desde los mismos datos que los CSV: no hay números
escritos a mano en los gráficos.
"""
from __future__ import annotations

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

from .comun import FIGURAS  # noqa: E402

COLOR_FRONTERA = "#b2182b"
COLOR_DOMINADA = "#c9c9c9"


def _preparar() -> None:
    FIGURAS.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({"figure.dpi": 130, "font.size": 8, "axes.grid": True,
                         "grid.alpha": 0.25, "axes.spines.top": False,
                         "axes.spines.right": False})


def heatmap_monte_carlo(filas: list[dict], kappa: int = 200, top_carreras: int = 15):
    """Frecuencia de aparición en el top-3 por perfil y carrera (κ elegido)."""
    _preparar()
    datos = [f for f in filas if f["kappa"] == kappa]
    if not datos:
        return None
    ranking: dict[str, float] = {}
    for fila in datos:
        ranking[fila["carrera"]] = ranking.get(fila["carrera"], 0) + fila["freq_top3"]
    carreras = [c for c, _ in sorted(ranking.items(), key=lambda kv: -kv[1])][:top_carreras]
    perfiles = sorted({f["perfil"] for f in datos})
    matriz = np.zeros((len(perfiles), len(carreras)))
    etiquetas = {}
    for fila in datos:
        if fila["carrera"] in carreras:
            matriz[perfiles.index(fila["perfil"]), carreras.index(fila["carrera"])] = \
                fila["freq_top3"]
            etiquetas[fila["carrera"]] = fila["nombre"]
    fig, ax = plt.subplots(figsize=(9, 4.2))
    imagen = ax.imshow(matriz, cmap="YlGnBu", vmin=0, vmax=1, aspect="auto")
    ax.set_xticks(range(len(carreras)))
    ax.set_xticklabels([f"{c}\n{etiquetas[c][:14]}" for c in carreras],
                       rotation=90, fontsize=6)
    ax.set_yticks(range(len(perfiles)))
    ax.set_yticklabels(perfiles, fontsize=7)
    ax.set_title(f"Frecuencia de aparición en el top-3 (Dirichlet κ={kappa}, 10 000 sims)")
    fig.colorbar(imagen, ax=ax, label="frecuencia")
    fig.tight_layout()
    ruta = FIGURAS / f"monte_carlo_heatmap_top3_kappa{kappa}.png"
    fig.savefig(ruta)
    plt.close(fig)
    return ruta




def barras_estabilidad(estabilidad: list[dict]):
    """Jaccard medio del top-3 frente al ranking configurado, por perfil y κ."""
    _preparar()
    if not estabilidad:
        return None
    perfiles = sorted({e["perfil"] for e in estabilidad})
    kappas = sorted({e["kappa"] for e in estabilidad})
    indice = np.arange(len(perfiles))
    ancho = 0.8 / max(1, len(kappas))
    fig, ax = plt.subplots(figsize=(8, 3.4))
    for i, kappa in enumerate(kappas):
        valores = []
        for perfil in perfiles:
            fila = next((e for e in estabilidad
                         if e["perfil"] == perfil and e["kappa"] == kappa), None)
            valores.append(fila["jaccard_top3_media"] if fila else 0)
        ax.bar(indice + i * ancho, valores, ancho, label=f"κ={kappa}")
    ax.axhline(1.0, color="black", linewidth=0.6, linestyle=":")
    ax.set_xticks(indice + ancho * (len(kappas) - 1) / 2)
    ax.set_xticklabels(perfiles)
    ax.set_ylim(0, 1.05)
    ax.set_ylabel("Jaccard medio del top-3")
    ax.set_title("Estabilidad del top-3 frente a pesos simulados (1.0 = idéntico)")
    ax.legend(fontsize=7, ncol=len(kappas))
    fig.tight_layout()
    ruta = FIGURAS / "monte_carlo_estabilidad_por_perfil.png"
    fig.savefig(ruta)
    plt.close(fig)
    return ruta


def mapa_pareto(filas: list[dict], escenario: str = "costo_min_registrado"):
    """Afinidad vs costo con la frontera marcada, un panel por perfil."""
    _preparar()
    datos = [f for f in filas if f["escenario"] == escenario]
    if not datos:
        return None
    perfiles = sorted({f["perfil"] for f in datos})
    columnas = 5
    filas_grafico = (len(perfiles) + columnas - 1) // columnas
    fig, ejes = plt.subplots(filas_grafico, columnas,
                             figsize=(3 * columnas, 2.4 * filas_grafico), squeeze=False)
    for i, perfil in enumerate(perfiles):
        ax = ejes[i // columnas][i % columnas]
        propios = [f for f in datos if f["perfil"] == perfil]
        for fila in propios:
            ax.scatter(fila["costo_ref"], fila["afinidad"], s=16,
                       color=COLOR_FRONTERA if fila["no_dominado"] else COLOR_DOMINADA,
                       zorder=3 if fila["no_dominado"] else 2)
            if fila["no_dominado"]:
                ax.annotate(fila["carrera"], (fila["costo_ref"], fila["afinidad"]),
                            fontsize=5, xytext=(2, 2), textcoords="offset points")
        frontera = sorted([f for f in propios if f["no_dominado"]],
                          key=lambda f: f["costo_ref"])
        if len(frontera) > 1:
            ax.step([f["costo_ref"] for f in frontera], [f["afinidad"] for f in frontera],
                    where="post", color=COLOR_FRONTERA, linewidth=0.8, alpha=0.6)
        ax.set_title(f"{perfil} (n={len(propios)})", fontsize=7)
        ax.tick_params(labelsize=6)
    for j in range(len(perfiles), filas_grafico * columnas):
        ejes[j // columnas][j % columnas].axis("off")
    fig.suptitle(f"Frontera de Pareto afinidad × costo ({escenario}): "
                 "rojo = no dominada, gris = dominada", fontsize=9)
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    ruta = FIGURAS / f"pareto_{escenario}.png"
    fig.savefig(ruta)
    plt.close(fig)
    return ruta


def barras_ablacion(filas: list[dict]):
    """Cobertura y estabilidad de cada variante de ablación."""
    _preparar()
    if not filas:
        return None
    nombres = [f["modelo"] for f in filas]
    fig, ejes = plt.subplots(1, 2, figsize=(9, 3.6))
    ejes[0].barh(nombres, [f["perfiles_con_tres"] for f in filas], color="#4c72b0")
    ejes[0].set_xlim(0, 10)
    ejes[0].set_xlabel("perfiles con ≥3 candidatas (cobertura, no precisión)")
    ejes[0].invert_yaxis()
    estabilidad = [1.0 if f["jaccard_top3_vs_completo"] is None
                   else f["jaccard_top3_vs_completo"] for f in filas]
    ejes[1].barh(nombres, estabilidad, color="#55a868")
    ejes[1].set_xlim(0, 1.05)
    ejes[1].set_xlabel("Jaccard del top-3 frente al modelo completo")
    ejes[1].invert_yaxis()
    fig.suptitle("Ablación: la cobertura NO es precisión", fontsize=9)
    fig.tight_layout(rect=(0, 0, 1, 0.93))
    ruta = FIGURAS / "ablacion_componentes.png"
    fig.savefig(ruta)
    plt.close(fig)
    return ruta

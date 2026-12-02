"""M0: recomendación explicable basada en el catálogo Manantial (datos ficticios)."""
import csv
import json
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'data' if (ROOT / 'data').exists() else ROOT.parent / 'data'
NOTAS = {'AD': 1.0, 'A': 2/3, 'B': 1/3, 'C': 0.0}


def cargar_csv(nombre):
    with (DATA / nombre).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def etiquetas(texto):
    return {t.strip().casefold() for t in texto.split(';') if t.strip()}


def evaluar_costos(presupuesto, minimo, maximo):
    if presupuesto is None:
        return 'sin presupuesto informado'
    if presupuesto >= maximo:
        return 'rango referencial cubierto'
    if presupuesto >= minimo:
        return 'rango referencial parcialmente cubierto'
    return 'por debajo del mínimo referencial'


def recomendar(perfil, carreras, peso_intereses=0.7):
    """Solo devuelve carreras con evidencia literal; no rellena alternativas sin respaldo."""
    if not 0 <= peso_intereses <= 1:
        raise ValueError('El peso debe estar entre 0 y 1')
    intereses = etiquetas(perfil.get('intereses', ''))
    presupuesto = perfil.get('presupuesto_mensual_soles')
    presupuesto = int(presupuesto) if presupuesto not in (None, '') else None
    resultados = []
    for carrera in carreras:
        afines = etiquetas(carrera['intereses_afines'])
        comunes = intereses & afines
        if not comunes:
            continue
        i = len(comunes) / len(intereses)
        cursos = [x.strip() for x in carrera['cursos_relacionados'].split(';')]
        disponibles = [NOTAS[perfil['nota_'+x]] for x in cursos if perfil.get('nota_'+x) in NOTAS]
        # Si no hay notas completas, no fingimos que conocemos la afinidad académica.
        a = sum(disponibles) / len(cursos) if len(disponibles) == len(cursos) else None
        s = peso_intereses*i + (1-peso_intereses)*a if a is not None else i
        minimo, maximo = int(carrera['pension_mensual_min_soles_ref']), int(carrera['pension_mensual_max_soles_ref'])
        resultados.append({
            'id': carrera['id'], 'nombre': carrera['nombre'], 'tipo': carrera['tipo'],
            'puntaje_afinidad': round(100*s, 4), 'afinidad_intereses': round(i, 4),
            'afinidad_academica': None if a is None else round(a, 4),
            'notas_completas': a is not None, 'intereses_coincidentes': sorted(comunes),
            'duracion_anios': int(carrera['duracion_anios']),
            'pension_minima_ref': minimo, 'pension_maxima_ref': maximo,
            'viabilidad': evaluar_costos(presupuesto, minimo, maximo),
            'requisitos': carrera['requisitos'], 'salidas_laborales': carrera['salidas_laborales'],
        })
    return sorted(resultados, key=lambda x: (-x['puntaje_afinidad'], x['id']))


def siguiente_pregunta(perfil, carreras):
    r = recomendar(perfil, carreras)
    intereses = etiquetas(perfil.get('intereses', ''))
    if len(r) < 3:
        return {'motivo': 'menos de tres candidatos con evidencia',
                'pregunta': '¿Qué otras actividades disfrutas hacer? Puedes elegir varias o decir que aún no sabes.',
                'opciones': ['programar', 'dibujar', 'investigar', 'ayudar a personas', 'organizar', 'armar cosas', 'redes sociales', 'idiomas']}
    cercanas = [x for x in r if r[0]['puntaje_afinidad'] - x['puntaje_afinidad'] <= 5]
    if len(cercanas) >= 2:
        ids = {x['id'] for x in cercanas}
        vocab = set().union(*(etiquetas(c['intereses_afines']) for c in carreras if c['id'] in ids)) - intereses
        opciones = sorted(vocab)[:8]
        if opciones:
            return {'motivo': 'candidatos con puntajes cercanos', 'pregunta': '¿Cuáles de estas actividades también te interesan?', 'opciones': opciones}
    return {'motivo': 'explorar preferencias', 'pregunta': '¿Qué prefieres explorar: estudios técnicos, universitarios o ambos?', 'opciones': ['técnicos', 'universitarios', 'ambos']}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--perfil', default='P01')
    parser.add_argument('--evaluar', action='store_true')
    args = parser.parse_args()
    carreras, perfiles = cargar_csv('manantial-carreras.csv'), cargar_csv('manantial-perfiles.csv')
    if args.evaluar:
        for p in perfiles:
            r = recomendar(p, carreras)
            print(p['id'], 'candidatos:', len(r), '|', ', '.join(x['nombre'] for x in r[:3]) or 'Necesita explorar intereses')
        print('Cobertura de tres candidatos:', sum(len(recomendar(p,carreras)) >= 3 for p in perfiles), '/', len(perfiles))
    else:
        p = next((p for p in perfiles if p['id'] == args.perfil.upper()), None)
        if p is None:
            parser.error('Perfil inexistente')
        r = recomendar(p, carreras)
        print(json.dumps({'perfil': p['id'], 'cantidad_candidatos': len(r), 'recomendaciones': r[:3], 'pregunta': siguiente_pregunta(p,carreras)}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()

"""Prototipo CLI de tool calling con Ollama. Solo perfiles ficticios."""
import json
import argparse
from motor_vocacional import cargar_csv, recomendar, siguiente_pregunta, etiquetas

SYSTEM = ('Eres un orientador vocacional en español para una demo con perfiles ficticios. '
          'Orienta sin decidir. Usa herramientas antes de hablar sobre carreras o costos. '
          'No inventes datos, becas, salarios ni instituciones. Los puntajes no son probabilidades. '
          'Si faltan tres opciones, pide explorar intereses; no rellenes con carreras sin evidencia. '
          'Responde brevemente; los resultados exactos de herramientas aparecen aparte.')


def main():
    from ollama import Client
    parser = argparse.ArgumentParser()
    parser.add_argument('--perfil', default='P01')
    parser.add_argument('--modelo', default='qwen3:1.7b')
    args = parser.parse_args()
    carreras = cargar_csv('manantial-carreras.csv')
    perfiles = cargar_csv('manantial-perfiles.csv')
    perfil = next((p.copy() for p in perfiles if p['id'] == args.perfil.upper()), None)
    if perfil is None:
        parser.error('Perfil inexistente')
    vocabulario = set().union(*(etiquetas(c['intereses_afines']) for c in carreras))
    cliente = Client(timeout=120)

    def obtener_recomendaciones() -> str:
        """Calcula las tres primeras carreras respaldadas por el perfil ficticio actual."""
        r = recomendar(perfil, carreras)
        return json.dumps({'cantidad':len(r), 'recomendaciones':r[:3]}, ensure_ascii=False)

    def obtener_pregunta() -> str:
        """Elige una pregunta de exploración según la cobertura y los empates del ranking."""
        return json.dumps(siguiente_pregunta(perfil, carreras), ensure_ascii=False)

    def consultar_carrera(id_carrera: str) -> str:
        """Consulta una carrera por su identificador oficial, por ejemplo C01."""
        c = next((c for c in carreras if c['id'] == id_carrera.upper()), None)
        return json.dumps(c or {'error':'ID inexistente'}, ensure_ascii=False)

    herramientas = {f.__name__:f for f in [obtener_recomendaciones, obtener_pregunta, consultar_carrera]}
    anterior = ''
    print('DEMO: perfil ficticio', perfil['id'], '| intereses:', perfil['intereses'])
    print('Escribe salir para terminar. Para confirmar intereses usa /intereses programar; crear aplicaciones')
    while True:
        texto = input('\nTú: ').strip()
        if texto.lower() == 'salir':
            break
        if texto.startswith('/intereses '):
            nuevos = etiquetas(texto[len('/intereses '):])
            invalidos = nuevos - vocabulario
            if invalidos:
                print('Etiquetas no disponibles:', ', '.join(sorted(invalidos)), '. Pide alternativas al guía.')
                continue
            perfil['intereses'] = '; '.join(sorted(etiquetas(perfil['intereses']) | nuevos))
            print('Intereses confirmados:', perfil['intereses'])
            print('Motor:', obtener_recomendaciones())
            continue
        mensajes = [{'role':'system','content':SYSTEM},
                    {'role':'user','content':f"Perfil ficticio actual: {json.dumps(perfil, ensure_ascii=False)}. Intervención anterior: {anterior[:350]}. Solicitud: {texto}"}]
        try:
            for _ in range(3):
                respuesta = cliente.chat(model=args.modelo, messages=mensajes, tools=list(herramientas.values()), think=False, options={'num_ctx':4096,'num_predict':180,'temperature':0.1})
                mensajes.append(respuesta.message)
                llamadas = respuesta.message.tool_calls or []
                if not llamadas:
                    anterior = respuesta.message.content or ''
                    print('Guía (texto generado):', anterior)
                    break
                for llamada in llamadas[:2]:
                    nombre = llamada.function.name
                    fn = herramientas.get(nombre)
                    try:
                        resultado = fn(**dict(llamada.function.arguments)) if fn else '{"error":"Herramienta no disponible"}'
                    except (TypeError, AttributeError, ValueError):
                        resultado = '{"error":"Argumentos incorrectos"}'
                    print('Herramienta:', nombre, '\n', resultado)
                    mensajes.append({'role':'tool','tool_name':nombre,'content':resultado})
            else:
                print('Límite de herramientas alcanzado. Consulta el resultado del motor.')
        except Exception as e:
            print('Ollama no pudo responder:', type(e).__name__)
            print('Modo de respaldo (sin LLM):', obtener_pregunta())
            print('Motor:', obtener_recomendaciones())


if __name__ == '__main__':
    main()

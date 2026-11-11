"""Genera src/data/seed.json y supabase/exalmar_setup.sql.
Fuentes:
  1) Inventario depurado de Quant (Descarga y Recepción, con ficha técnica completa)
  2) Hoja "DIAGRAMA DE BLOQUES" de Exalmar (etapas 3 a 11: equipo + N° SAP; ficha técnica pendiente)
Uso: python scripts/generar_datos.py docs/Exalmar_Callao_Fase1_Inventario_Depurado.xlsx [docs/Diagrama_de_bloques_Planta_Callao.xlsx]
"""
import json, os, sys, math, datetime
import pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from diagrama import SISTEMAS_DIAGRAMA, leer as leer_diagrama

xlsx = sys.argv[1]
ruta_diagrama = sys.argv[2] if len(sys.argv) > 2 else "docs/Diagrama_de_bloques_Planta_Callao.xlsx"
inv = pd.read_excel(xlsx, sheet_name="Inventario")

ETAPAS = [
  # codigo, nombre, orden, estado, descripcion, entrada, salida
  ("DESCA","Descarga de materia prima",1,"activo","La chata (planta flotante) succiona la anchoveta de las bodegas de la embarcación con agua de mar y la envía a planta por mangueras submarinas.","Pescado en bodega de la embarcación","Mezcla pescado + agua de mar hacia los desaguadores"),
  ("RECEP","Recepción, pesaje y almacenamiento",2,"activo","Se separa el agua de bombeo, se pesa la materia prima por batch en tolvas y se almacena en pozas antes de alimentar a cocinas.","Pescado con agua de bombeo","Materia prima pesada hacia el tolvín de cocinas"),
  ("COCCI","Cocción",3,"en_desarrollo","Tres cocinadores de fuego indirecto calientan el pescado con vapor a 90–100 °C para coagular la proteína y liberar grasa.","Materia prima","Pescado cocido"),
  ("PRENS","Prestrainer y prensado",4,"en_desarrollo","El prestrainer drena líquido y las prensas separan la torta (sólido) del licor de prensa (líquido).","Pescado cocido","Torta de prensa + licor de prensa"),
  ("ACEIT","Separación y obtención de aceite",5,"en_desarrollo","Separadoras y centrífugas recuperan sólidos y separan aceite crudo, lodos y agua de cola.","Licor de prensa","Aceite crudo, sólidos y agua de cola"),
  ("EVAPO","Planta evaporadora",6,"en_desarrollo","Concentra el agua de cola en efectos de evaporación para reincorporarla a la torta.","Agua de cola","Concentrado"),
  ("SECAD","Secado",7,"en_desarrollo","Secadores rotadisk, rotatubo y de aire caliente bajan la humedad de ~65 % a 7–8 %.","Torta + concentrado + sólidos","Harina seca"),
  ("MOLIE","Enfriado, purificado y molienda",8,"en_desarrollo","Enfriador, purificador y molinos dan la granulometría final y retiran impurezas.","Harina seca caliente","Harina molida"),
  ("ENSAQ","Antioxidante y ensaque",9,"en_desarrollo","Se agrega antioxidante, se pesa en sacos de 50 kg y se almacena.","Harina molida","Harina ensacada"),
  ("CALDE","Calderos",10,"en_desarrollo","Seis calderos a gas natural generan el vapor para cocción, secado y evaporación.","Gas natural + agua tratada","Vapor"),
  ("PAMA","Tratamiento de efluentes (PAMA)",11,"en_desarrollo","Tromeles, trampas de grasa, celdas DAF y separadora ambiental recuperan sólidos y grasa del agua de bombeo.","Agua de bombeo","Agua tratada + sólidos y aceite recuperados"),
]
# Explicaciones en lenguaje simple (para operarios y visitantes)
ETAPA_SIMPLE = {
 "DESCA":"El barco llega con la anchoveta. Una plataforma en el mar, llamada chata, la jala con agua de mar por mangueras grandes, como un aspirador gigante, hasta la planta.",
 "RECEP":"Al llegar, se le quita el agua al pescado, se pesa para saber cuánto llegó y se guarda en pozas, como piscinas, hasta que toque cocinarlo.",
 "COCCI":"El pescado se cocina con vapor, como cuando haces un sudado, para que la grasa se suelte.",
 "PRENS":"El pescado cocido se aplasta, como al hacer puré, para separar la parte sólida del líquido.",
 "ACEIT":"Del líquido se saca el aceite de pescado usando máquinas que giran muy rápido.",
 "EVAPO":"El agua que sobra se calienta hasta que queda un jarabe espeso con proteína, que se aprovecha.",
 "SECAD":"La pasta de pescado se seca con calor hasta que queda casi sin agua.",
 "MOLIE":"La harina se enfría, se limpia de basura y se muele fina como azúcar.",
 "ENSAQ":"Se le pone un protector (antioxidante) y se guarda en sacos de 50 kilos.",
 "CALDE":"Los calderos hacen el vapor que usan la cocina y los secadores.",
 "PAMA":"El agua usada se limpia antes de devolverla al mar, y se recupera la grasa que traía.",
}
SIST_SIMPLE = {
 "GEPOT":"Motores que dan la fuerza a toda la chata.",
 "COMPR":"Hacen aire a presión para empujar el pescado por las mangueras.",
 "BOMVA":"Chupan el aire para que el pescado suba desde el barco.",
 "IBODE":"Echan agua a las bodegas del barco para que el pescado flote y salga fácil.",
 "TRAMP":"Las mangueras y tanques por donde viaja el pescado hasta la orilla.",
 "SINEU":"Abren y cierran las válvulas con aire, como interruptores.",
 "DESAG":"Coladores gigantes que le quitan el agua al pescado.",
 "TRAMA":"Fajas con malla que llevan el pescado y terminan de escurrirlo.",
 "SPESA":"Balanzas gigantes que pesan el pescado para saber cuánto llegó.",
 "TOBOG":"Resbaladeras que llevan el pescado a cada poza.",
 "POALM":"Piscinas donde se guarda el pescado; un tornillo gigante lo saca.",
 "TMECA":"Tornillos gigantes que juntan el pescado de las pozas.",
 "ALIME":"La bomba que manda el pescado a la cocina.",
 "TELEC":"Los tableros con botones y cables que prenden y controlan las máquinas.",
}
SIST_ORDEN = {"GEPOT":1,"COMPR":2,"BOMVA":3,"IBODE":4,"TRAMP":5,"SINEU":6,
              "DESAG":1,"TRAMA":2,"SPESA":3,"TOBOG":4,"POALM":5,"TMECA":6,"ALIME":7,"TELEC":8}
SIST_DESC = {
 "GEPOT":"Motores de combustión que dan energía a la chata.",
 "COMPR":"Compresores que generan el flujo para el sistema de descarga.",
 "BOMVA":"Bombas de vacío del sistema Fishman de succión.",
 "IBODE":"Bombas de cebado y baldeo para inundar las bodegas.",
 "TRAMP":"Mangueras de succión y tanques de transferencia.",
 "SINEU":"Compresores auxiliares y válvulas neumáticas.",
 "DESAG":"Desaguadores rotativos y vibratorios que separan el agua de bombeo.",
 "TRAMA":"Transportadores de malla y rastra.",
 "SPESA":"Tolvas de pesaje por batch, tableros e impresoras de reporte.",
 "TOBOG":"Toboganes que guían la materia prima a las pozas.",
 "POALM":"Pozas de almacenamiento y sus helicoidales extractores.",
 "TMECA":"Transportadores helicoidales colectores de pozas.",
 "ALIME":"Bomba lamella y tolva que alimentan al tolvín de cocinas.",
 "TELEC":"Tableros de fuerza, control y variadores de la zona de recepción.",
}

def clean(v):
    if v is None: return None
    if isinstance(v, float) and math.isnan(v): return None
    if isinstance(v, (pd.Timestamp, datetime.datetime, datetime.date)): return str(v)[:10]
    if hasattr(v, "item"): v = v.item()
    if isinstance(v, str) and v.strip() in ("", "-", "nan"): return None
    return v

def linea(desc):
    d = desc.upper()
    n, s = "NORTE" in d, "SUR" in d
    return "Norte y Sur" if n and s else "Norte" if n else "Sur" if s else None

def oracion(t):
    t = str(t).strip().lower()
    return t[:1].upper() + t[1:]

sistemas = {}
for _, r in inv.iterrows():
    sistemas[r.Sistema_cod] = dict(codigo=r.Sistema_cod, nombre=oracion(r.Sistema), etapa=r.Unidad_cod,
                                   orden=SIST_ORDEN.get(r.Sistema_cod, 99), descripcion=SIST_DESC.get(r.Sistema_cod), explicacion=SIST_SIMPLE.get(r.Sistema_cod))
activos = []
for _, r in inv.iterrows():
    a = dict(inv_id=int(r.ID), sap=clean(r.SAP), sap_padre=clean(r.SAP_padre),
             clasificacion="equipo" if r.Clasificacion=="Equipo" else "item",
             familia=clean(r.Familia), descripcion=str(r.Descripcion).strip(), placa=clean(r.Placa),
             marca=clean(r.Marca), modelo=clean(r.Modelo), serie=clean(r.Serie), linea=linea(str(r.Descripcion)),
             sistema=r.Sistema_cod, dato_tecnico=clean(r.Dato_tecnico), valor=clean(r.Valor),
             unidad_medida=clean(r.Unidad_medida), tipo_dato=clean(r.Tipo_dato), potencia_kw=clean(r.Potencia_kW),
             observacion=clean(r.Observacion_inventario), inventariador=clean(r.Inventariador),
             fecha_registro=clean(r.Fecha_registro), foto_url=clean(r.Foto_URL), pendientes=clean(r.Pendientes))
    for k in ("placa","serie","modelo","marca"):
        if a[k] is not None: a[k] = str(int(a[k])) if isinstance(a[k], float) and a[k].is_integer() else str(a[k])
    for k in ("sap","sap_padre"):
        if a[k] is not None: a[k] = int(a[k])
    activos.append(a)

# ---- Etapas 3 a 11 desde el diagrama de bloques ----
for cod, (etp, nom, orden, simple) in SISTEMAS_DIAGRAMA.items():
    sistemas[cod] = dict(codigo=cod, nombre=nom, etapa=etp, orden=orden, descripcion=None, explicacion=simple)
for i, e in enumerate(leer_diagrama(ruta_diagrama)):
    activos.append(dict(inv_id=900000 + i, sap=e["sap"], sap_padre=None, clasificacion="equipo",
                        familia=e["familia"], descripcion=e["descripcion"], placa=None, marca=None, modelo=None,
                        serie=None, linea=None, sistema=e["sistema"], dato_tecnico=None, valor=None,
                        unidad_medida=None, tipo_dato=None, potencia_kw=None,
                        observacion=f"Tomado del diagrama de bloques (celda {e['celda']})", inventariador=None,
                        fecha_registro=None, foto_url=None, pendientes=e["pendientes"]))

etapas = [dict(codigo=c,nombre=n,orden=o,estado=e,descripcion=d,explicacion=ETAPA_SIMPLE.get(c),entrada=i,salida=s) for c,n,o,e,d,i,s in ETAPAS]
json.dump(dict(etapas=etapas, sistemas=sorted(sistemas.values(), key=lambda x:(x["etapa"],x["orden"])), activos=activos),
          open("src/data/seed.json","w",encoding="utf-8"), ensure_ascii=False, indent=1)

def q(v):
    if v is None: return "null"
    if isinstance(v,(int,float)): return str(v)
    return "'" + str(v).replace("'","''") + "'"
esquema = open("scripts/plantillas/esquema.sql", encoding="utf-8").read()
L = ["-- =====================================================================",
     "-- EXALMAR · Planta Callao · SETUP COMPLETO DE BASE DE DATOS (un solo archivo)",
     "-- Pegar todo en Supabase > SQL Editor > Run. Se puede ejecutar más de una vez:",
     "-- no borra nada ni duplica datos.",
     "-- Generado por scripts/generar_datos.py desde el inventario Quant/Exalmar (jul–set 2026).",
     "-- =====================================================================",
     "begin;", "", "-- ---------- 1. ESQUEMA Y SEGURIDAD ----------", esquema.strip(), "",
     "-- ---------- 2. DATOS: etapas 1-2 del inventario Quant + etapas 3-11 del diagrama de bloques ----------"]
for e in etapas:
    L.append(f"insert into etapas (codigo,nombre,orden,estado,descripcion,explicacion,entrada,salida) values ({q(e['codigo'])},{q(e['nombre'])},{e['orden']},{q(e['estado'])},{q(e['descripcion'])},{q(e['explicacion'])},{q(e['entrada'])},{q(e['salida'])}) on conflict (codigo) do update set explicacion = excluded.explicacion, estado = excluded.estado;")
for s in sistemas.values():
    L.append(f"insert into sistemas (codigo,nombre,etapa_id,orden,descripcion,explicacion) select {q(s['codigo'])},{q(s['nombre'])},id,{s['orden']},{q(s['descripcion'])},{q(s['explicacion'])} from etapas where codigo={q(s['etapa'])} on conflict (codigo) do update set explicacion = excluded.explicacion;")
cols = ["inv_id","sap","sap_padre","clasificacion","familia","descripcion","placa","marca","modelo","serie","linea","dato_tecnico","valor","unidad_medida","tipo_dato","potencia_kw","observacion","inventariador","fecha_registro","foto_url","pendientes"]
for a in activos:
    L.append(f"insert into activos ({','.join(cols)},sistema_id) select {','.join(q(a[c]) for c in cols)},id from sistemas where codigo={q(a['sistema'])} on conflict (inv_id) do nothing;")
L.append("")
L.append("-- ---------- 3. CUENTAS CON ROL INICIAL (jefe y encargados) ----------")
L.append("-- Si esas cuentas ya existen, se les asigna su rol y área; si se crean después, lo reciben solas.")
L.append("update perfiles p set rol = r.rol,")
L.append("       etapa_id = case when r.rol = 'delegado' then (select id from etapas where codigo = r.etapa_codigo) end,")
L.append("       nombre = coalesce(p.nombre, r.nombre)")
L.append("  from privado.roles_iniciales r")
L.append(" where lower(p.email) = r.email and (p.rol is null or p.rol = 'trabajador');")
L.append("")
L.append("commit;")
L.append("")
L.append("-- ---------- NOTAS ----------")
L.append("-- * jefe@exalmar.com entra como JEFE; recepcion@ y descarga@exalmar.com como ENCARGADOS de su área.")
L.append("--   Para otro jefe, agrega su correo en privado.roles_iniciales o cámbialo desde la app (Equipo).")
L.append("-- * Quien crea su cuenta desde la app (nombre y celular; el correo es opcional) entra como")
L.append("--   TRABAJADOR INTERNO al instante.")
L.append("-- * UNA SOLA VEZ, para que nadie tenga que confirmar su correo:")
L.append("--   Authentication > Sign In / Providers > Email > desactiva 'Confirm email' > Save.")
L.append("")
L.append(f"-- Verificación: debe devolver {len(etapas)} etapas, {len(sistemas)} sistemas, {len(activos)} activos y el bucket de voz.")
L.append("select (select count(*) from etapas) as etapas, (select count(*) from sistemas) as sistemas, (select count(*) from activos) as activos,")
L.append("       (select count(*) from storage.buckets where id = 'notas-voz') as bucket_voz;")
open("supabase/exalmar_setup.sql","w",encoding="utf-8").write("\n".join(L)+"\n")
print(len(etapas), len(sistemas), len(activos))

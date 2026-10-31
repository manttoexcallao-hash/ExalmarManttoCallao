"""Lee la hoja "DIAGRAMA DE BLOQUES" (Planta Callao) y clasifica cada equipo en su etapa y sistema.

En la hoja cada bloque es una celda con el nombre del equipo y, en la celda de abajo, su N° SAP.
Las etapas 1 y 2 (Descarga y Recepción) ya vienen del inventario de Quant, así que aquí se omiten.
"""
import re
import openpyxl

# sistema -> (etapa, nombre, orden, explicación simple)
SISTEMAS_DIAGRAMA = {
    "TOLCO": ("COCCI", "Tolvines de alimentación", 1, "Embudos que reciben el pescado justo antes de la cocina."),
    "COCIN": ("COCCI", "Cocinadores", 2, "Ollas gigantes que cocinan el pescado con vapor."),
    "PREST": ("PRENS", "Prestrainers", 1, "Coladores que escurren el líquido antes de prensar."),
    "PRENS": ("PRENS", "Prensas", 2, "Aplastan el pescado cocido para sacarle el líquido."),
    "LICPR": ("PRENS", "Licor de prensa", 3, "Bombas y tanques que llevan el líquido de las prensas."),
    "THPRE": ("PRENS", "Transportadores de torta", 4, "Tornillos que llevan la torta (la parte sólida) a los secadores."),
    "SEPAR": ("ACEIT", "Separadoras", 1, "Máquinas que giran rápido y sacan los sólidos que quedan en el líquido."),
    "CENTR": ("ACEIT", "Centrífugas", 2, "Giran aún más rápido y separan el aceite del agua."),
    "TKACE": ("ACEIT", "Tanques y bombas de aceite", 3, "Donde se guarda y se mueve el aceite de pescado."),
    "EFECT": ("EVAPO", "Efectos de evaporación", 1, "Calientan el agua de cola para que se vuelva un jarabe espeso."),
    "CONCE": ("EVAPO", "Agua de cola y concentrado", 2, "Tanques y bombas del líquido que entra y sale de la evaporadora."),
    "VACIO": ("EVAPO", "Vacío y enfriamiento", 3, "Bombas que hacen vacío y enfrían con agua de mar."),
    "RODIS": ("SECAD", "Secadores rotadisk", 1, "Primer secado: discos calientes que giran dentro de la pasta."),
    "ROTUB": ("SECAD", "Secadores rotatubo", 2, "Segundo secado: tubos calientes que giran."),
    "SACCI": ("SECAD", "Secador de aire caliente y ciclones", 3, "Último secado con aire caliente; los ciclones separan el polvo."),
    "THSEC": ("SECAD", "Transportadores de secado", 4, "Tornillos que llevan la harina entre secadores."),
    "ENFPU": ("MOLIE", "Enfriador y purificadores", 1, "Enfrían la harina y le quitan la basura que vino del mar."),
    "MOLIN": ("MOLIE", "Molinos", 2, "Muelen la harina hasta dejarla fina como azúcar."),
    "THMOL": ("MOLIE", "Transportadores de harina", 3, "Tornillos que llevan la harina molida."),
    "ANTIO": ("ENSAQ", "Antioxidante", 1, "Agrega el protector para que la harina no se dañe."),
    "ENSAC": ("ENSAQ", "Silos, balanzas y fajas", 2, "Guardan, pesan en sacos de 50 kg y llevan los sacos al almacén."),
    "THENS": ("ENSAQ", "Transportadores de ensaque", 3, "Tornillos que llevan la harina hasta la balanza."),
    "CALDR": ("CALDE", "Calderos", 1, "Hacen el vapor que usa toda la planta."),
    "BOMCA": ("CALDE", "Bombas de agua de calderos", 2, "Empujan el agua limpia hacia los calderos."),
    "AGUCA": ("CALDE", "Agua y vapor", 3, "Preparan el agua y reparten el vapor."),
    "TROME": ("PAMA", "Tromeles y agua de bombeo", 1, "Coladores giratorios que atrapan escamas y restos del agua usada."),
    "FLOTA": ("PAMA", "Trampas de grasa y celdas de flotación", 2, "Hacen que la grasa suba a la superficie para sacarla."),
    "ESPUM": ("PAMA", "Tratamiento de espuma", 3, "Tratan la espuma con grasa que se recupera del agua."),
    "SEPPA": ("PAMA", "Separadoras y aceite PAMA", 4, "Recuperan el aceite que traía el agua usada."),
    "LODOS": ("PAMA", "Lodos y tricanter", 5, "Separan los lodos y recuperan lo último de sólidos y aceite."),
}

CORRECCIONES = [
    (r"\bBBA\b", "BOMBA"), (r"RECILRCULACION", "RECIRCULACION"), (r"OPMOTIZADA", "OSMOTIZADA"),
    (r"PRE_STRAINNER", "PRESTRAINER"), (r"TROMELL", "TROMEL"), (r"TANQ\.", "TANQUE"),
    (r"COLECT\.", "COLECTOR"), (r"FLOTA\.", "FLOTACION"), (r"\bTK\b", "TANQUE"), (r"^TH - ", "TH-"),
]


def limpiar(nombre: str) -> str:
    n = re.sub(r"\s+", " ", nombre.replace("\n", " ")).strip()
    for a, b in CORRECCIONES:
        n = re.sub(a, b, n)
    return n


def familia(n: str) -> str:
    reglas = [
        (r"^TH\b", "Transportador helicoidal"), (r"^BOMBA", "Bomba"), (r"^TANQUE", "Tanque"),
        (r"^COCINADOR", "Cocinador"), (r"^PRESTRAINER", "Prestrainer"), (r"^PRENSA", "Prensa"),
        (r"^SEPARADORA", "Separadora"), (r"^CENTRIFUGA", "Centrífuga"), (r"^TRICANTER", "Centrífuga tricanter"),
        (r"^INTERCAMBIADOR", "Intercambiador calor"), (r"^EFECTO", "Evaporador"), (r"^SECADOR", "Secador"),
        (r"^CICLON", "Ciclón"), (r"^ENFRIADOR", "Enfriador"), (r"^PURIFICADOR", "Purificador"),
        (r"^MOLINO", "Molino"), (r"^TOLVIN", "Tolva"), (r"^SILO", "Silo"), (r"^BALANZA", "Balanza"),
        (r"^FAJA", "Transportador faja"), (r"^CALDERO", "Caldero"), (r"^FILTRO ROTATIVO", "Tromel"),
        (r"^TRAMPA", "Trampa de grasa"), (r"^CELDA", "Celda flotación"), (r"^MANIFOLD", "Manifold"),
        (r"^CAJA", "Caja de aire"), (r"^ACEITE", "Tanque"), (r"^CONDENSADO", "Tanque"),
    ]
    for r, f in reglas:
        if re.search(r, n):
            return f
    return "Equipo"


def sistema_de(n: str, fila: int, col: int):
    """Devuelve el código de sistema o None si el bloque no se carga."""
    if re.search(r"TRANSFOMADOR|LLAVE GENERAL|LODO HÚMEDO|^\*|BY PASS|^\|$", n, re.I):
        return None
    if re.match(r"^(\d+ - )?TH\b", n):
        if col < 54:
            return None  # transportadores de recepción: ya están en el inventario de Quant
        return "THPRE" if col <= 71 else "THSEC" if col <= 96 else "THMOL" if col <= 121 else "THENS"
    if 33 <= fila <= 49 and col <= 51 and "TOLVIN" not in n:
        return None  # zona de descarga/recepción (fase 1, viene del inventario)
    reglas = [
        (r"COCINADOR", "COCIN"), (r"TOLVIN COCINA|^TOLVIN$", "TOLCO"),
        (r"PRESTRAINER", "PREST"), (r"^PRENSA", "PRENS"), (r"LICOR DE PRENSA", "LICPR"),
        (r"TRICANTER|SEPARADORA AMBIENTAL|LODOS|PULMON TSA|DESGRASADO|BOMBA AL INTERCAMBIADOR|^INTERCAMBIADOR DE CALOR$", "LODOS"),
        (r"PAMA|ACEITE ACIDO", "SEPPA"),
        (r"ESPUMA|EMISOR", "ESPUM"),
        (r"^SEPARADORA-", "SEPAR"), (r"^CENTRIFUGA-", "CENTR"),
        (r"ACEITE|LICOR DE SEPARADORAS|INTERCAMBIADOR DE PLACAS", "TKACE"),
        (r"^EFECTO", "EFECT"), (r"CONCENTRADO|RECIRCULACION EFECTO|AGUA COLA|AGITADOR", "CONCE"),
        (r"BOMBA DE VACIO|AGUA DE MAR|CAJA DE AIRE", "VACIO"),
        (r"ROTADISK", "RODIS"), (r"ROTATUBO", "ROTUB"), (r"SECADOR SAC|CICLON", "SACCI"),
        (r"ENFRIADOR|PURIFICADOR", "ENFPU"), (r"MOLINO", "MOLIN"),
        (r"ANTIOXIDANTE", "ANTIO"), (r"SILO|BALANZA ENSAQUE|FAJA", "ENSAC"),
        (r"^CALDERO", "CALDR"), (r"M ETAP", "BOMCA"), (r"DESAEREADOR|OSMOTIZADA|MANIFOLD|CONDENSADO", "AGUCA"),
        (r"FILTRO ROTATIVO|AGUA BLANCA|AGUA ROJA", "TROME"),
        (r"TRAMPA DE GRASA|CELDA|ECUALIZADOR|BOMBA DE RECIRCULACION", "FLOTA"),
        (r"^BOMBA ALIMENTACION", "FLOTA" if col <= 41 else "LODOS"),
    ]
    for r, s in reglas:
        if re.search(r, n):
            return s
    return None


def leer(ruta: str):
    ws = openpyxl.load_workbook(ruta, data_only=True)["DIAGRAMA DE BLOQUES"]
    celdas = {(c.row, c.column): c.value for fila in ws.iter_rows() for c in fila if c.value is not None}
    equipos, vistos = [], {}
    for (fila, col), v in sorted(celdas.items()):
        if not isinstance(v, str):
            continue
        nombre = limpiar(v)
        nombre = re.sub(r"^\d+ - ", "", nombre)
        sis = sistema_de(nombre, fila, col)
        if not sis:
            continue
        sap = celdas.get((fila + 1, col))
        sap = int(sap) if isinstance(sap, (int, float)) else None
        clave = (sis, nombre)
        vistos[clave] = vistos.get(clave, 0) + 1
        if vistos[clave] > 1:
            nombre = f"{nombre} ({vistos[clave]})"
        pend = ["Ficha técnica pendiente (solo figura en el diagrama de bloques)"]
        if sap is None:
            pend.insert(0, "Equipo sin N° SAP")
        equipos.append(dict(sistema=sis, descripcion=nombre, sap=sap, familia=familia(nombre),
                            pendientes="; ".join(pend), celda=f"F{fila}C{col}"))
    return equipos


if __name__ == "__main__":
    import sys, collections
    eq = leer(sys.argv[1])
    c = collections.Counter(SISTEMAS_DIAGRAMA[e["sistema"]][0] for e in eq)
    print(len(eq), dict(c))
    for e in eq:
        print(e["sistema"], e["sap"], e["familia"], "|", e["descripcion"])

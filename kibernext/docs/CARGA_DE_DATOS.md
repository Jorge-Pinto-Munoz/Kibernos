# Cómo cargar a los profesionales

## Archivos
| Archivo | Quién lo llena | Contiene | Confidencialidad |
|---|---|---|---|
| `plantillas/KiberNext_carga_profesionales.xlsx` | Delivery Support + Talent Acquisition | Profesionales, Habilidades, Proyectos, Certificaciones, Consentimiento | Interna (sin sueldos) |
| `plantillas/KiberNext_costos_CONFIDENCIAL.xlsx` | Solo Service Manager / Finanzas | Sueldo base, gratificación, bonos, otros | **Restringida** |
| Carpeta de CVs (PDF) | Delivery Support | `KN-101.pdf`, `KN-102.pdf`… | Privada, sin enlaces públicos |

## Reglas
1. **Llave única** `id_profesional` (KN-101…): la asigna Delivery Support y une todas las hojas y el nombre del CV.
2. El **consentimiento** se registra en su hoja con fecha y medio. Sin consentimiento «Sí», el perfil no se publica.
3. No incluir: RUT, dirección, fecha de nacimiento, motivos de salida, datos contractuales ni sueldos (estos van en el archivo de costos).
4. Los resultados de proyectos deben ser **verificables**; si no lo son, déjalos vacíos.

## Flujo recomendado (piloto de 5 personas primero)
Formulario/Excel → revisión de Delivery Support (calidad) → Talent Acquisition valida habilidades → consentimiento registrado → carga a KiberNext → publicación autorizada.

## Estado de la importación en el prototipo
- ✅ Hoy: se importa **una hoja CSV** (Profesionales) desde «Control Center → Importar», con mapeo de columnas, validación y vista previa; y los **costos por CSV** desde «Costos».
- ✅ **Validador de Excel completo + CVs** (Control Center → Importar, «Modo revisión»): lee las 6 hojas, cruza los CVs por nombre de archivo (solo nombres; no lee ni sube el contenido), detecta columnas sensibles (RUT, sueldo, fecha de nacimiento…) y las ignora, y entrega un informe descargable (CSV). Prueba con `plantillas/EJEMPLO_con_errores_FICTICIO.xlsx`.
- ⏳ Siguiente etapa: subir los CVs a almacenamiento privado y aplicar consentimiento con evidencia. Requiere el backend (ver PROXIMOS_PASOS).

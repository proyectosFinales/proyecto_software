
import ubicaciones from "../data/ubicaciones.json";
import supabase from '../model/supabase.js';

export const actividades = [
    { value: 'Académico', label: 'Académico' },
    { value: 'Manufactura de alimentos', label: 'Manufactura de alimentos' },
    { value: 'Manufactura comercial', label: 'Manufactura comercial' },
    { value: 'Manufactura médica', label: 'Manufactura médica' },
    { value: 'Manufactura electrónica', label: 'Manufactura electrónica' },
    { value: 'Retail', label: 'Retail' },
    { value: 'Servicios del Estado', label: 'Servicios del Estado' },
    { value: 'Servicio financiero', label: 'Servicio financiero' },
    { value: 'Otra...', label: 'Otra...' }
];

const telRegex = /^(\+?506\s?)?[2-9]\d{7}$/;

// Obtener todas las provincias.
export const provincias = Object.keys(ubicaciones).map(p => ({
    value: p,
    label: p
}));

// Obtener cantones según la provincia seleccionada.
export function obtenerCantones(provincia) {
    return provincia
        ? Object.keys(ubicaciones[provincia.value] || {}).map(c => ({
            value: c,
            label: c
        }))
        : [];
}

// Obtener distritos según la provincia y el cantón seleccionados.
export function obtenerDistritos(provincia, canton) {
    return provincia && canton
        ? (ubicaciones[provincia.value]?.[canton.value] || []).map(d => ({
            value: d,
            label: d
        }))
        : [];
}

/**
 * Valida que un correo tenga información antes y después del símbolo '@'.
 * No restringe la extensión ni el formato específico del dominio.
 *
 * @param {string} correo - Dirección de correo que se desea validar.
 * @returns {boolean} True si coincide con el formato esperado; false en caso contrario.
 */
function validarCorreo(correo) {
    // Expresión regular: texto antes del '@', seguido de '@' y texto después.
    const regex = /^[^\s@]+@[^\s@]+$/;

    // Comprueba si el correo coincide con la expresión regular.
    return regex.test(correo);
}

export async function validarFormulario(estudiante_id, nombreEmpresa, actividadEmpresa, activity, provinciaEmpresa, cantonEmpresa, distritoEmpresa, 
                                nombreAsesor, puestoAsesor, telefonoContacto, correoContacto, nombreHR, telefonoHR, correoHR,
                                contexto, justificacion, sintomas, impacto, nombreDepartamento, situacionLaboral, selectedTipoProyecto, selectedCategoria,
                                anioPropuesto, semestrePropuesto) {
    if(nombreEmpresa === '') {
        return "Debe ingresar el nombre de la empresa" ;
    }
    else if(!actividadEmpresa?.value){
        return "Debe seleccionar la actividad de la empresa" ;
    }
    else if(actividadEmpresa.value === "Otra..." && (activity === '' || activity === 'Otra...')){
        return "Debe ingresar la actividad de la empresa" ;
    }
    else if(provinciaEmpresa === '' || cantonEmpresa === '' || distritoEmpresa === '') {
        return "Debe seleccionar la provincia, el cantón y el distrito donde se ubica la empresa" ;
    }
    else if(nombreAsesor === "") {
        return "Debe escribir el nombre del asesor" ;
    }
    else if(puestoAsesor === "") {
        return "Debe escribir el puesto del asesor" ;
    }
    else if (telefonoContacto === "" || !telRegex.test(telefonoContacto)) {
        return "El número de teléfono del asesor industrial no cumple con un formato válido. Debe ser 8 dígitos, con o sin prefijo +506." ;
    }
    else if(correoContacto === "" || validarCorreo(correoContacto) === false) {
        return "Debe ingresar el correo del contacto con el formato: nombre@dominio.com" ;
    }
    else if(nombreHR === "") {
        return "Debe escribir el nombre del contacto de recursos humanos" ;
    }
    else if (telefonoHR === "" || !telRegex.test(telefonoHR)) {
        return "El número de teléfono del contacto RRHH no cumple con un formato válido. Debe ser 8 dígitos, con o sin prefijo +506." ;
    }
    else if (correoHR === "" || validarCorreo(correoHR) === false) {
        return "Debe ingresar el correo de recursos humanos con el formato: nombre@dominio.com" ;
    }
    else if(contexto === ""){
        return "Debe escribir el contexto" ;
    }
    else if(justificacion === ""){
        return "Debe escribir la justificación" ;
    }
    else if(sintomas === ""){
        return "Debe escribir los síntomas principales" ;
    }
    else if(impacto === ""){
        return "Debe escribir los efectos o impactos para la empresa" ;
    }
    else if(nombreDepartamento === "" || nombreDepartamento.length > 40){
        return "Debe escribir el nombre del departamento de máximo 40 caracteres." ;
    }
    else if(!situacionLaboral?.value){
        return "Debe seleccionar su situación laboral." ;
    }
    else if(selectedTipoProyecto === null){
        return "Debe seleccionar un tipo de proyecto" ;
    }
    else if(selectedCategoria === null){
        return "Debe seleccionar una categoría" ;
    }
    else if(anioPropuesto === null || semestrePropuesto === null) {
        return "Debe seleccionar el semestre y el año propuesto." ;
    }
    else if (await existenAnteproyectos(estudiante_id, semestrePropuesto.value, anioPropuesto.value)) {
        return "No puede ingresar más de un anteproyecto para el mismo semestre." ;
    }
    return true;
}

//--------------------------------------- VALIDACIÓN FINAL Y ESCRITURA
async function consultarContactos(nombreContact){
    const { data, error } = await supabase
        .from('ContactoEmpresa')
        .select('id, nombre')
        .eq('nombre', nombreContact);
    if (error) throw error;
    return data.length === 0 ? "empty" : data[0].id;
}

async function insertarContacto(nombreContact, dept, mail, phone, empresaID){
    const { data, error } = await supabase
        .from('ContactoEmpresa')
        .insert({
            empresa_id: empresaID,
            nombre: nombreContact,
            departamento: dept,
            correo: mail,
            telefono: phone
        })
        .select('id');
    if (error) throw error;
    const id = data?.[0]?.id;
    if (!id) throw new Error('No se pudo obtener el id del contacto insertado.');
    return id;
}

async function insertarAnteContact(anteproyecto, contacto, rrhh){
    const { error } = await supabase
        .from('AnteproyectoContacto')
        .insert({
            anteproyecto_id: anteproyecto,
            contacto_id: contacto,
            rrhh_id: rrhh
        });
    if (error) throw error;
}

function prepararHistorial(estudianteId, haPerdido, historialReprobacion){
    if (!haPerdido || !historialReprobacion?.length) return [];
    const semestreMap = { '1': 'I', '2': 'II', I: 'I', II: 'II' };
    const historial = historialReprobacion.map(entry => ({
        estudiante_id: estudianteId,
        causa: entry.causa?.value,
        semestre: semestreMap[entry.semestre?.value],
        anio: parseInt(entry.anio, 10),
        detalle: 'Añadido durante creación de anteproyecto'
    }));
    if (historial.some(h => !h.causa || !h.semestre || !h.anio || Number.isNaN(h.anio))) {
        throw new Error('Hay datos inválidos en el historial de reprobación.');
    }
    return historial;
}

async function revertirCambios(creados){
    try {
        if (creados.anteproyecto) {
            await supabase.from('AnteproyectoContacto').delete().eq('anteproyecto_id', creados.anteproyecto);
            await supabase.from('Anteproyecto').delete().eq('id', creados.anteproyecto);
        }
        if (creados.historialIds.length) {
            await supabase.from('HistorialReprobacion').delete().in('id', creados.historialIds);
        }
        for (const id of creados.contactos) {
            await supabase.from('ContactoEmpresa').delete().eq('id', id);
        }
        if (creados.empresa) {
            await supabase.from('Empresa').delete().eq('id', creados.empresa);
        }
    } catch (err) {
        console.error('[guardarAnteproyecto] No se pudo revertir por completo:', err);
    }
}

/**
 * Termina las validaciones que dependen de la BD (solo lecturas) y recién
 * después ejecuta todas las inserciones y actualizaciones, con reversión
 * de lo creado si alguna falla.
 */
export async function guardarAnteproyecto(datos){
    const {
        estudianteId, nombreEmpresa, tipoEmpresa, provinciaEmpresa, cantonEmpresa, distritoEmpresa,
        actividadEmpresa, activity, nombreAsesor, puestoAsesor, telefonoContacto, correoContacto,
        nombreHR, telefonoHR, correoHR, contexto, justificacion, sintomas, impacto,
        nombreDepartamento, situacionLaboral, selectedTipoProyecto, selectedCategoria,
        anioPropuesto, semestrePropuesto, haPerdido, historialReprobacion
    } = datos;

    if (!estudianteId) throw new Error('No hay un estudiante asociado a la sesión.');

    // 1) Validaciones restantes: solo consultas, sin escribir en la BD.
    const empresaExistente = await consultarEmpresas(nombreEmpresa);
    const contactoExistente = await consultarContactos(nombreAsesor);
    const rrhhExistente = await consultarContactos(nombreHR);
    const historialData = prepararHistorial(estudianteId, haPerdido, historialReprobacion);

    const creados = { empresa: null, contactos: [], anteproyecto: null, historialIds: [] };

    // 2) Escrituras: recién después de que todo lo anterior pasó.
    try {
        let empresaId = empresaExistente;
        if (empresaId === "empty" || !empresaId) {
            const insertada = await insertarEmpresa(
                nombreEmpresa, tipoEmpresa, provinciaEmpresa, cantonEmpresa,
                distritoEmpresa, actividadEmpresa, activity
            );
            if (insertada !== true) throw new Error('No se pudo insertar la empresa.');
            empresaId = await consultarEmpresas(nombreEmpresa);
            if (empresaId === "empty" || !empresaId) {
                throw new Error('No se pudo resolver la empresa para el anteproyecto.');
            }
            creados.empresa = empresaId;
        }

        let contactoId = contactoExistente;
        if (contactoId === "empty" || !contactoId) {
            contactoId = await insertarContacto(nombreAsesor, puestoAsesor, correoContacto, telefonoContacto, empresaId);
            creados.contactos.push(contactoId);
        }

        let rrhhId = rrhhExistente;
        if (rrhhId === "empty" || !rrhhId) {
            rrhhId = await insertarContacto(nombreHR, 'Recursos Humanos', correoHR, telefonoHR, empresaId);
            creados.contactos.push(rrhhId);
        }

        if (contactoId === "empty" || !contactoId || rrhhId === "empty" || !rrhhId) {
            throw new Error('No se pudieron resolver los contactos del anteproyecto.');
        }

        const { data, error } = await supabase
            .from('Anteproyecto')
            .insert({
                estudiante_id: estudianteId,
                empresa_id: empresaId,
                actividad: activity,
                contexto: contexto,
                justificacion: justificacion,
                sintomas: sintomas,
                impacto: impacto,
                tipo: selectedTipoProyecto.value,
                departamento: nombreDepartamento,
                estado: 'Pendiente',
                categoria_id: selectedCategoria.value,
                semestre: semestrePropuesto.value,
                año: anioPropuesto.value
            })
            .select('id');
        if (error) throw error;
        const anteproyectoId = data?.[0]?.id;
        if (!anteproyectoId) {
            throw new Error('El anteproyecto se guardó pero no se pudo obtener su id.');
        }
        creados.anteproyecto = anteproyectoId;

        await insertarAnteContact(anteproyectoId, contactoId, rrhhId);

        let advertenciaHistorial = null;
        if (historialData.length) {
            const { data: historialInsertado, error: historialError } = await supabase
                .from('HistorialReprobacion')
                .insert(historialData)
                .select('id');
            if (historialError) {
                advertenciaHistorial = 'El anteproyecto se guardó, pero hubo un error guardando el historial de reprobación.';
            } else {
                creados.historialIds = (historialInsertado || []).map(h => h.id);
            }
        }

        // La actualización del estudiante va al final: si falla algo antes, no queda escritura a medias.
        const { error: updateEstudianteError } = await supabase
            .from('Estudiante')
            .update({ situacion_laboral: situacionLaboral.value })
            .eq('estudiante_id', estudianteId);
        if (updateEstudianteError) {
            throw new Error(`Error actualizando datos del estudiante: ${updateEstudianteError.message}`);
        }

        return { anteproyectoId, advertenciaHistorial };
    } catch (err) {
        await revertirCambios(creados);
        throw err;
    }
}

//--------------------------------------- CONSULTAS
async function existenAnteproyectos(estudiante_id, semestrePropuesto, anioPropuesto){
    const { data, error } = await supabase
        .from('Anteproyecto')
        .select('id')
        .eq('estudiante_id', estudiante_id)
        .eq('semestre', semestrePropuesto)
        .eq('año', anioPropuesto)
        .limit(1);

    if (error) throw error;
    return data.length > 0;
}

export async function consultarEmpresas(nombreEmpresa){
    try{
        const { data, error } = await supabase
            .from('Empresa')
            .select(`id, nombre`)
            .eq('nombre', nombreEmpresa);
        if (error) throw error;

        if(data.length === 0){
            return "empty";
        }
        else{
            return data[0].id;
        }
    } catch(err){
        console.error('[consultarEmpresas] Error al buscar empresas: ', err);
        throw err;
    }
}

//--------------------------------------- INSERCIONES
export async function insertarEmpresa(nombreEmpresa, tipoEmpresa, provinciaEmpresa, cantonEmpresa, distritoEmpresa, actividadEmpresa, activity){
    try{
        const { error } = await supabase
        .from('Empresa')
        .insert({
            nombre: nombreEmpresa,
            tipo: tipoEmpresa,
            provincia: provinciaEmpresa?.value ?? provinciaEmpresa ?? '',
            canton: cantonEmpresa?.value ?? cantonEmpresa ?? '',
            distrito: distritoEmpresa?.value ?? distritoEmpresa ?? '',
            actividad: actividadEmpresa?.value === 'Otra...'
                ? activity
                : (actividadEmpresa?.value ?? '')
        })
        if (error){
            throw error;
        }
    } catch(err){
        console.error('[insertarEmpresa] Error al insertar empresa: ', err);
        throw err;
    }
    return true;
}
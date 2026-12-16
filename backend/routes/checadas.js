const express = require('express');
const fs = require('fs');
const pool = require('../db/pool');
const verifyDevice = require('../middleware/device');
const { searchFace } = require('../services/rekognition');
const { calcularChecada, validarVentanaEntrada } = require('../services/turnos');
const {
    obtenerRutaAudio,
    obtenerAudioEntradaAnticipada,
    normalizarPrimerNombre,
} = require('../services/polly');

const router = express.Router();

router.post('/', verifyDevice, async (req, res) => {
    const { imagen, tipo = 'entrada' } = req.body;
    if (!imagen) {
        return res.status(400).json({ message: 'imagen es requerida' });
    }

    try {
        const recognition = await searchFace(imagen);
        const match = recognition.FaceMatches?.[0];
        if (!match || !match.Face || !match.Face.FaceId) {
            return res.status(404).json({ message: 'No se encontró una coincidencia facial' });
        }

        const faceId = match.Face.FaceId;
        const confidence = match.Similarity || null;

        const empleadoResult = await pool.query(
            `SELECT e.id AS empleado_id, e.nombre_completo, e.turno_id, e.registro_facial_pendiente, t.hora_inicio, t.minutos_anticipacion
             FROM empleados e
             LEFT JOIN turnos t ON e.turno_id = t.id
             WHERE e.face_id = $1`,
            [faceId]
        );

        if (empleadoResult.rows.length === 0) {
            return res.status(404).json({ message: 'Empleado no encontrado' });
        }

        const empleado = empleadoResult.rows[0];
        if (empleado.registro_facial_pendiente) {
            return res.status(403).json({ message: 'Debe completar el registro facial primero' });
        }
        const empleadoId = empleado.empleado_id;

        // Validar que solo se pueda registrar una entrada y una salida por día, y en el orden correcto.
        const hoy = new Date();
        const checadasDelDiaRes = await pool.query(
            `SELECT tipo FROM checadas 
             WHERE empleado_id = $1 
               AND timestamp >= $2::date 
               AND timestamp < ($2::date + '1 day'::interval)
             ORDER BY timestamp ASC`,
            [empleadoId, hoy]
        );

        const checadasDelDia = checadasDelDiaRes.rows;

        if (tipo === 'entrada') {
            if (checadasDelDia.some(c => c.tipo === 'entrada')) {
                return res.status(409).json({ message: `Solo se permite un registro de 'entrada' por día.` });
            }
        } else if (tipo === 'salida') {
            if (checadasDelDia.some(c => c.tipo === 'salida')) {
                return res.status(409).json({ message: `Solo se permite un registro de 'salida' por día.` });
            }
            if (!checadasDelDia.some(c => c.tipo === 'entrada')) {
                return res.status(400).json({ message: `Debes registrar una 'entrada' antes de poder registrar una 'salida'.` });
            }
        }

        const ahora = new Date();

        // Validar ventana de registro anticipado únicamente para entradas con turno asignado
        if (tipo === 'entrada' && empleado.turno_id && empleado.hora_inicio) {
            const ventana = validarVentanaEntrada(
                {
                    hora_inicio: empleado.hora_inicio,
                    minutos_anticipacion: empleado.minutos_anticipacion,
                },
                ahora
            );

            if (!ventana.permitido) {
                const audioAvisoUrl = await obtenerAudioEntradaAnticipada({
                    id: empleadoId,
                    nombre_completo: empleado.nombre_completo,
                });
                return res.status(422).json({
                    codigo: 'ENTRADA_ANTICIPADA',
                    message: 'Aún no puedes registrar tu entrada',
                    empleado_nombre: normalizarPrimerNombre(empleado.nombre_completo),
                    minutos_anticipacion: ventana.minutos_anticipacion,
                    hora_permitida: ventana.hora_permitida,
                    audio_url: audioAvisoUrl,
                });
            }
        }

        const calculo = (tipo === 'entrada' && empleado.turno_id && empleado.hora_inicio)
            ? calcularChecada({ hora_inicio: empleado.hora_inicio }, ahora)
            : {
                es_retardo: false,
                minutos_diferencia: 0,
            };

        const insertResult = await pool.query(
            `INSERT INTO checadas (
                empleado_id,
                dispositivo_id,
                sucursal_id,
                tipo,
                turno_id,
                es_retardo,
                minutos_diferencia,
                confianza_facial
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, timestamp, tipo, es_retardo, minutos_diferencia`,
            [
                empleadoId,
                req.device.id,
                req.device.sucursal_id,
                tipo,
                empleado.turno_id,
                calculo.es_retardo,
                calculo.minutos_diferencia,
                confidence,
            ]
        );

        let tipoAudio = 'entrada_puntual';
        if (tipo === 'salida') {
            tipoAudio = 'salida';
        } else if (calculo.es_retardo) {
            tipoAudio = 'entrada_retardo';
        }

        const rutaAudio = obtenerRutaAudio(empleadoId, tipoAudio);
        const audioUrl = rutaAudio && fs.existsSync(rutaAudio) ? `/audio/${empleadoId}_${tipoAudio}.mp3` : null;

        res.status(201).json({
            ...insertResult.rows[0],
            empleado_id: empleadoId,
            confianza_facial: confidence,
            audio_url: audioUrl,
        });
    } catch (error) {
        console.error('POST checadas error:', error);
        res.status(500).json({ message: 'Error interno' });
    }
});

module.exports = router;

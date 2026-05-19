import { Injectable, OnModuleInit } from '@nestjs/common';
import { Telegraf, Markup } from 'telegraf';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Cita } from '../citas/entities/cita.entity';
 
const TOKEN = '8847087926:AAHVmrd62vCcjFDggFcgqnXsJLrlxdh1VLo';
 
interface SesionUsuario {
  paso: string;
  barbero?: string;
  servicio?: string;
  fecha?: string;
  nombre?: string;
}
 
@Injectable()
export class TelegramService implements OnModuleInit {
  private bot: Telegraf;
  private sesiones: Map<number, SesionUsuario> = new Map();
 
  constructor(
    @InjectRepository(Cita)
    private citasRepository: Repository<Cita>,
  ) {
    this.bot = new Telegraf(TOKEN);
  }
 
  async onModuleInit() {
    // ─────────────────────────────────────────────
    // RECORDATORIOS: revisa cada 5 minutos si hay
    // citas que empiecen en ~1 hora y no se hayan
    // notificado todavía
    // ─────────────────────────────────────────────
    setInterval(async () => {
      await this.enviarRecordatorios();
    }, 5 * 60 * 1000); // cada 5 minutos
 
    // Manejar botones inline (Confirmar / Cancelar)
    this.bot.on('callback_query', async (ctx) => {
      const data = (ctx.callbackQuery as any).data as string;
      const chatId = ctx.callbackQuery.from.id;
 
      if (data.startsWith('confirmar_')) {
        const citaId = parseInt(data.split('_')[1]);
        await this.citasRepository.update(citaId, { estado: 'confirmada' });
        await ctx.reply('✅ ¡Cita confirmada! Te esperamos 💈');
        await ctx.answerCbQuery();
      }
 
      if (data.startsWith('cancelar_')) {
        const citaId = parseInt(data.split('_')[1]);
        await this.citasRepository.update(citaId, { estado: 'cancelada' });
        await ctx.reply('❌ Cita cancelada. Puedes agendar una nueva cuando quieras con 📅 Agendar cita.');
        await ctx.answerCbQuery();
      }
    });
 
    // ─────────────────────────────────────────────
    // FLUJO NORMAL DEL BOT (sin cambios)
    // ─────────────────────────────────────────────
 
    this.bot.start(ctx => {
      this.sesiones.set(ctx.from.id, { paso: 'inicio' });
      ctx.reply(
        '✂️ Bienvenido a *BarberAdmin*\n\nAquí puedes agendar tu cita fácilmente.',
        { parse_mode: 'Markdown', ...Markup.keyboard([['📅 Agendar cita']]).resize() }
      );
    });
 
    this.bot.hears('📅 Agendar cita', async ctx => {
      this.sesiones.set(ctx.from.id, { paso: 'nombre' });
      ctx.reply('¿Cuál es tu nombre?');
    });
 
    this.bot.on('text', async ctx => {
      const texto = ctx.message.text;
 
      if (texto === '📅 Agendar cita') return;
 
      const sesion = this.sesiones.get(ctx.from.id) || { paso: 'inicio' };
 
      if (sesion.paso === 'nombre') {
        sesion.nombre = texto;
        sesion.paso = 'barbero';
        this.sesiones.set(ctx.from.id, sesion);
 
        const res = await fetch('http://https://barberadmin-back-production.up.railway.app/barberos');
        const barberos: any[] = await res.json();
        const botones = barberos.map(b => [b.name]);
        ctx.reply('¿Con cuál barbero quieres tu cita?', Markup.keyboard(botones).resize());
 
      } else if (sesion.paso === 'barbero') {
        sesion.barbero = texto;
        sesion.paso = 'servicio';
        this.sesiones.set(ctx.from.id, sesion);
 
        const res = await fetch('http://https://barberadmin-back-production.up.railway.app/servicios');
        const servicios: any[] = await res.json();
        const botones = servicios.map(s => [`${s.nombre} - $${s.precio}`]);
        ctx.reply('¿Qué servicio deseas?', Markup.keyboard(botones).resize());
 
      } else if (sesion.paso === 'servicio') {
        sesion.servicio = texto.split(' - ')[0];
        sesion.paso = 'fecha';
        this.sesiones.set(ctx.from.id, sesion);
 
        const hoy = new Date();
        const botones: string[][] = [];
        for (let i = 0; i < 7; i++) {
          const d = new Date(hoy);
          d.setDate(d.getDate() + i);
          botones.push([d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })]);
        }
        ctx.reply('¿Para qué día?', Markup.keyboard(botones).resize());
 
      } else if (sesion.paso === 'fecha') {
        sesion.fecha = texto;
        sesion.paso = 'hora';
        this.sesiones.set(ctx.from.id, sesion);
 
        const ahora = new Date();
        let fechaSeleccionada = new Date();
        for (let i = 0; i < 7; i++) {
          const d = new Date(ahora);
          d.setDate(d.getDate() + i);
          const label = d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
          if (label === texto) { fechaSeleccionada = d; break; }
        }
 
        const inicioDia = new Date(fechaSeleccionada);
        inicioDia.setHours(0, 0, 0, 0);
        const finDia = new Date(fechaSeleccionada);
        finDia.setHours(23, 59, 59, 999);
 
        const citasOcupadas = await this.citasRepository.find({
          where: {
            barbero: sesion.barbero,
            fechaHora: Between(inicioDia, finDia)
          }
        });
 
        const horasOcupadas = citasOcupadas.map(cita => {
          const h = cita.fechaHora.getHours().toString().padStart(2, '0');
          const m = cita.fechaHora.getMinutes().toString().padStart(2, '0');
          return `${h}:${m}`;
        });
 
        const todasLasHoras = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
 
        const esHoy = fechaSeleccionada.getDate() === ahora.getDate() &&
                      fechaSeleccionada.getMonth() === ahora.getMonth() &&
                      fechaSeleccionada.getFullYear() === ahora.getFullYear();
 
        const horaActual = ahora.getHours();
        const minutoActual = ahora.getMinutes();
 
        const horasDisponibles = todasLasHoras.filter(hora => {
          if (horasOcupadas.includes(hora)) return false;
          if (esHoy) {
            const [h, m] = hora.split(':').map(Number);
            if (h < horaActual || (h === horaActual && m <= minutoActual)) return false;
          }
          return true;
        });
 
        const botones: string[][] = [];
        for (let i = 0; i < horasDisponibles.length; i += 2) {
          botones.push(horasDisponibles.slice(i, i + 2));
        }
 
        if (botones.length === 0) {
          ctx.reply('Lo siento, ya no hay horas disponibles para ese día.', { ...Markup.keyboard([['📅 Agendar cita']]).resize() });
          this.sesiones.delete(ctx.from.id);
        } else {
          ctx.reply('¿A qué hora?', Markup.keyboard(botones).resize());
        }
 
      } else if (sesion.paso === 'hora') {
        const hora = texto;
        const sesionFinal = this.sesiones.get(ctx.from.id)!;
 
        const ahora = new Date();
        let fechaCita = new Date();
        for (let i = 0; i < 7; i++) {
          const d = new Date(ahora);
          d.setDate(d.getDate() + i);
          const label = d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
          if (label === sesionFinal.fecha) { fechaCita = d; break; }
        }
        const [h, m] = hora.split(':');
        fechaCita.setHours(parseInt(h), parseInt(m), 0, 0);
 
        const citaExistente = await this.citasRepository.findOne({
          where: {
            barbero: sesionFinal.barbero,
            fechaHora: fechaCita
          }
        });
 
        if (citaExistente) {
          ctx.reply('⚠️ Alguien acaba de reservar esa misma hora. Intenta con otro horario.', { ...Markup.keyboard([['📅 Agendar cita']]).resize() });
          this.sesiones.delete(ctx.from.id);
          return;
        }
 
        // ──────────────────────────────────────────
        // GUARDAR chatId para poder notificar luego
        // ──────────────────────────────────────────
        await this.citasRepository.save({
          clienteNombre: sesionFinal.nombre,
          clienteTelefono: '',
          barbero: sesionFinal.barbero,
          servicio: sesionFinal.servicio,
          fechaHora: fechaCita,
          estado: 'pendiente',
          telegramChatId: ctx.from.id, // <-- NUEVO: guarda el chat id
          notificado: false,            // <-- NUEVO: aún no notificado
        });
 
        this.sesiones.delete(ctx.from.id);
        ctx.reply(
          `✅ *Cita confirmada*\n\n👤 ${sesionFinal.nombre}\n✂️ ${sesionFinal.servicio} con ${sesionFinal.barbero}\n📅 ${sesionFinal.fecha} a las ${hora}`,
          { parse_mode: 'Markdown', ...Markup.keyboard([['📅 Agendar cita']]).resize() }
        );
 
      } else if (sesion.paso === 'inicio') {
        ctx.reply(
          '👋 ¡Hola! Para agendar una nueva cita usa el botón de abajo.',
          { parse_mode: 'Markdown', ...Markup.keyboard([['📅 Agendar cita']]).resize() }
        );
      }
    });
 
    this.bot.launch();
    console.log('🤖 Bot de Telegram iniciado');
  }
 
  // ─────────────────────────────────────────────────────────────
  // MÉTODO: revisa BD y manda recordatorio si faltan ~60 minutos
  // ─────────────────────────────────────────────────────────────
  private async enviarRecordatorios() {
    const ahora = new Date();
 
    // Ventana: citas entre 55 y 65 minutos desde ahora
    const desde = new Date(ahora.getTime() + 55 * 60 * 1000);
    const hasta = new Date(ahora.getTime() + 65 * 60 * 1000);
 
    const citas = await this.citasRepository.find({
      where: {
        fechaHora: Between(desde, hasta),
        estado: 'pendiente',
        notificado: false,
      }
    });
 
    for (const cita of citas) {
      // Solo notificar si tenemos el chatId del cliente
      if (!cita.telegramChatId) continue;
 
      const hora = cita.fechaHora.toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
 
      try {
        await this.bot.telegram.sendMessage(
          cita.telegramChatId,
          `⏰ *Recordatorio de cita*\n\nHola *${cita.clienteNombre}*, tu cita es en *1 hora*:\n✂️ ${cita.servicio} con ${cita.barbero}\n🕐 Hoy a las ${hora}\n\n¿Confirmas tu asistencia?`,
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Sí, confirmo', callback_data: `confirmar_${cita.id}` },
                { text: '❌ Cancelar cita', callback_data: `cancelar_${cita.id}` },
              ]]
            }
          }
        );
 
        // Marca como notificada para no mandar el mensaje dos veces
        await this.citasRepository.update(cita.id, { notificado: true });
 
        console.log(`📲 Recordatorio enviado a ${cita.clienteNombre} (cita #${cita.id})`);
      } catch (error) {
        console.error(`❌ Error enviando recordatorio cita #${cita.id}:`, error);
      }
    }
  }
}
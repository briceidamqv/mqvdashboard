import { Component, OnInit, AfterViewInit } from '@angular/core';
import { Chart, registerables } from 'chart.js/auto';
import { FirebaseService } from '../../services/firebase/firebase.service';

import ChartDataLabels from 'chartjs-plugin-datalabels';

import { jsPDF } from 'jspdf';

import { AngularFirestore } from '@angular/fire/compat/firestore';


import dayjs from 'dayjs';


import isoWeek from 'dayjs/plugin/isoWeek';
import weekday from 'dayjs/plugin/weekday';
import isBetween from 'dayjs/plugin/isBetween';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import minMax from 'dayjs/plugin/minMax';


dayjs.extend(minMax)
dayjs.extend(isBetween);
dayjs.extend(isoWeek);
dayjs.extend(weekday);
dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.scss']
})
export class WelcomeComponent implements OnInit {

  chart: Chart | null = null;

  card = {
    grafico: true,  // O 'false', según tu lógica
    data: [/* Datos para el gráfico */]
  };

  // Propiedades a agregar
  totalAtenciones: number = 0;
  clientesAtendidos: number = 0;
  montoTotalAtencion: number = 0;
  reservasConfirmadas: number = 0;

  constructor(private firebaseService: FirebaseService, private firestore: AngularFirestore) {
    Chart.register(...registerables, ChartDataLabels);
  }


  //kpiCards
  kpiCards: {
    icon: string;
    titulo: string;
    valor: number;
    percent: number;
    color: string;
    clase: string;
    mostrarGrafico: boolean;
    descripcion?: string;  // Agregar la propiedad 'descripcion'
    incremento?: string;
    grafico?: boolean;  // Add grafico here
    data?: any[];       // Define data for the graphic if needed

  }[] = [];

  //Sección de Ventas
  anioSeleccionado: number = new Date().getFullYear(); // Año por defecto
  aniosDisponibles: number[] = [];


  anioSeleccionado2: number = new Date().getFullYear(); // Año por defecto
  aniosDisponibles2: number[] = [];

  anioSeleccionado3: number = new Date().getFullYear(); // Año por defecto
  aniosDisponibles3: number[] = [];


  chartMensual: any; // Referencia al gráfico Chart.js
  dataOriginal: any[] = []; // Para conservar los datos

  //SEMANAS
  semanaLabels: string[] = [];
  semanaDatos: number[] = [];
  chartSemanal: any;
  semanas: any[] = [];
  semanaSeleccionada: any = null;

  fechasPorSemana: string[] = [];

  chartAtenciones: any;

  chartAtencionesPorMes: any;     // para mes específico

  semanaLabelsUltimas4: string[] = [];
  semanaDatosUltimas4: number[] = [];

  semanaLabelsPorMes: string[] = [];
  semanaDatosPorMes: number[] = [];


  chartAtencionesUltimas4: any;
  chartAtenciones1: any;


  totalAtencionesMesAnterior: number = 0;

  // 🔵 Datos y gráfica para últimas 4 semanas
  filtroSemanal: string = 'ultimas4';
  chartAtencionesUltimas: any;
  semanaLabelsUltimas: string[] = [];
  semanaDatosUltimas: number[] = [];

  // Filtro para los últimos 4 meses
  filtroUltimos4Meses: string = 'ultimos4Meses';
  semanaLabelsUltimos4Meses: string[] = [];
  semanaDatosUltimos4Meses: number[] = [];
  chartAtencionesMensual: any;  // Para los últimos 4 meses
  chartAtencionesUltimos4Meses: any;


  totalAtencionesPorMes: number = 0;

  totalAtencionesPorAnio: number = 0;
  mesSeleccionado = '01'; // por defecto

  // Variables para los últimos 4 meses
  chartAtencionesMeses: any;
  mesLabelsUltimos: string[] = [];
  mesDatosUltimos: number[] = [];

  // Variables para Ranking de Atenciones
  anioRankingSeleccionado: number = new Date().getFullYear();
  mesRankingSeleccionado: string = '01'; // Mes por defecto
  //RANKING
  ranking: { nombre: string; atenciones: number; descripcion: string }[] = [];



  mesesDisponibles = [
    { value: '01', label: 'Enero' },
    { value: '02', label: 'Febrero' },
    { value: '03', label: 'Marzo' },
    { value: '04', label: 'Abril' },
    { value: '05', label: 'Mayo' },
    { value: '06', label: 'Junio' },
    { value: '07', label: 'Julio' },
    { value: '08', label: 'Agosto' },
    { value: '09', label: 'Septiembre' },
    { value: '10', label: 'Octubre' },
    { value: '11', label: 'Noviembre' },
    { value: '12', label: 'Diciembre' }
  ];

  ngOnInit(): void {
    this.firebaseService.getAttentions$().subscribe((data: any[]) => {
      console.log('🧾 Total documentos recibidos:', data.length);

      const debug = data.map(doc => ({
        nombre: doc.applicant?.names,
        proforma: doc.countproforma,
        totalclient: doc.detliquidationdollars?.totalclient
      }));
      console.table(debug);

      // 🎯 Construir ranking
      this.ranking = data
        .filter(doc => doc.reservedescription?.reserveconfirmed === true)
        .map(doc => {
          const texto = (doc.detailorder || '').toLowerCase();
          let tipo = 'Otro';

          if (texto.includes('boleto') || texto.includes('pasaje')) tipo = 'Pasajes';
          else if (texto.includes('equipaje')) tipo = 'Equipaje';
          else if (texto.includes('hotel')) tipo = 'Hotel';
          else if (texto.includes('seguro')) tipo = 'Seguro';
          else if (texto.includes('reserva')) tipo = 'Reserva';
          else if (texto.includes('vuelo')) tipo = 'Vuelo';

          let descripcion = texto;
          if (tipo === 'Pasajes') {
            const match = texto.match(/(\d+\s*pasajes?.+?(?:a\s+\w+)?)/);
            descripcion = match ? match[1] : texto.split(/[.,]/)[0];
          } else if (['Vuelo', 'Hotel', 'Seguro', 'Equipaje'].includes(tipo)) {
            descripcion = texto.split(/[.,]/)[0];
          } else {
            descripcion = texto.split(/[.,]/)[0].split(/\s+/).slice(0, 6).join(' ');
          }

          descripcion = `${tipo}: ${descripcion.charAt(0).toUpperCase() + descripcion.slice(1)}`;

          return {
            nombre: doc.applicant?.names || 'Sin nombre',
            atenciones: Number(doc.detliquidationdollars?.totalclient || 0),
            descripcion,
            fecha: doc.lastattention || ''
          };
        })
        .sort((a, b) => b.atenciones - a.atenciones)
        .slice(0, 4);
      // 🎯 KPIs
      const totalAtenciones = data.length;

      //************************************************************* MES ANTERIOR *************************************************************** */
      // 🔢 Aquí calculamos el progreso respecto al mes anterior
      const lastMonthDate = dayjs().subtract(1, 'month').startOf('month');
      const startOfLastMonth = lastMonthDate.toDate();
      const endOfLastMonth = lastMonthDate.endOf('month').toDate();

      // Filtrar atenciones del mes anterior
      const atencionesMesAnterior = data.filter(doc => {
        const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        const fecha = dayjs(rawFecha);
        return fecha.isBetween(startOfLastMonth, endOfLastMonth, null, '[]');
      }).length;

      // Calcular el progreso (aumento de las atenciones)
      const progreso = ((totalAtenciones - atencionesMesAnterior) / atencionesMesAnterior) * 100;

      // atenciones GENERALES del MES ACTUAL
      this.firestore.collection('clients').get().subscribe(snapshot => {
        const fechaActual = dayjs();
        const fechaMesAnterior = fechaActual.subtract(1, 'month');
        this.kpiCards.push();

        // Filtrar atenciones del mes actual
        const atencionesMesActual = data.filter(doc => {
          const fechaAtencion = dayjs(doc.lastattention?.toDate());
          return fechaAtencion.month() === fechaActual.month() && fechaAtencion.year() === fechaActual.year();
        });

        // Filtrar atenciones del mes anterior
        const atencionesMesAnterior = data.filter(doc => {
          const fechaAtencion = dayjs(doc.lastattention?.toDate());
          return fechaAtencion.month() === fechaMesAnterior.month() && fechaAtencion.year() === fechaMesAnterior.year();
        });

        // Calcular el total de atenciones para ambos meses
        const totalAtencionesMesActual = atencionesMesActual.length;
        const totalAtencionesMesAnterior = atencionesMesAnterior.length;

        // Calcular el valor nuevo
        const valorNuevo = totalAtencionesMesActual - totalAtencionesMesAnterior;

        // Calcular el porcentaje de cambio usando la fórmula correcta
        const porcentajeCambio = totalAtencionesMesAnterior > 0
          ? (valorNuevo / totalAtencionesMesAnterior) * 100 // Corregido: usamos mes anterior como divisor
          : 0;


        //************************************************************* SEMANA ANTERIOR *************************************************************** */
        // 🔢 Aquí calculamos el progreso respecto a la semana anterior
        const fechaActualSemana = dayjs();
        const inicioSemana = fechaActualSemana.startOf('week').toDate();

        const finSemana = fechaActualSemana.endOf('week').toDate();
        const fechaSemanaAnterior = fechaActualSemana.subtract(1, 'week');

        // Fecha de inicio y fin de la semana anterior
        const startOfSemanaAnterior = fechaSemanaAnterior.startOf('week').toDate();
        const endOfSemanaAnterior = fechaSemanaAnterior.endOf('week').toDate();

        // Filtrar atenciones de la semana actual
        const atencionesSemanaActual = data.filter(doc => {
          const rawFecha = doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000);
          const fecha = dayjs(rawFecha);
          return fecha.isSameOrAfter(inicioSemana) && fecha.isBefore(finSemana);
        });

        const inicioSemanaAnterior = fechaSemanaAnterior.startOf('week').toDate();
        const finSemanaAnterior = fechaSemanaAnterior.endOf('week').toDate();

        // Filtrar atenciones de la semana anterior
        const atencionesSemanaAnterior = data.filter(doc => {
          const rawFecha = doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000);
          const fecha = dayjs(rawFecha);
          return fecha.isBetween(inicioSemanaAnterior, finSemanaAnterior, null, '[]');
        });


        // Calcular el total de atenciones para ambas semanas
        const totalAtencionesSemanaActual = atencionesSemanaActual.length;
        const totalAtencionesSemanaAnterior = atencionesSemanaAnterior.length;

        // Calcular el valor nuevo (diferencia entre ambas semanas)
        const valorNuevoSemana = totalAtencionesSemanaActual - totalAtencionesSemanaAnterior;

        // Aplicar la fórmula para calcular el porcentaje de cambio (ahora con la semana anterior como divisor)
        const porcentajeCambioSemana = totalAtencionesSemanaAnterior > 0
          ? ((valorNuevoSemana / totalAtencionesSemanaAnterior) * 100)  // Corregido: usamos semana anterior como divisor
          : 0;


        // Aquí agregamos las nuevas tarjetas de KPI
        this.kpiCards.push(
          {
            icon: 'bi-bar-chart-line',
            titulo: 'Número Total de Atenciones',
            valor: totalAtenciones,
            percent: 100,
            color: this.getColor((totalAtenciones) * 100),
            clase: 'azul-mqv',
            mostrarGrafico: false
          },
          {
            icon: 'bi-bar-chart-line',
            titulo: 'Atenciones del mes actual',
            valor: totalAtencionesMesActual, // Aquí agregas la cantidad
            percent: porcentajeCambio, // Mostrar el porcentaje de cambio
            color: this.getColor(porcentajeCambio), // Color en función del porcentaje
            clase: 'azul-mqv',
            mostrarGrafico: false,
            descripcion: `Progreso: ${porcentajeCambio > 0 ? `Subió un ${porcentajeCambio.toFixed(2)}%` : `Bajó un ${Math.abs(porcentajeCambio).toFixed(2)}%`}`, // Descripción del progreso
            incremento: porcentajeCambio > 0 ? `+${Math.ceil(porcentajeCambio)}%` : (porcentajeCambio < 0 ? `${Math.ceil(porcentajeCambio)}%` : `0%`)

          },
          {
            icon: 'bi-bar-chart-line',
            titulo: 'Atenciones de la semana actual',
            valor: totalAtencionesSemanaActual,
            percent: porcentajeCambioSemana,  // Mostrar el porcentaje de cambio
            color: this.getColor(porcentajeCambioSemana),
            clase: 'azul-mqv',
            mostrarGrafico: false,
            descripcion: `Progreso: ${porcentajeCambioSemana > 0 ? `Subió un ${porcentajeCambioSemana.toFixed(2)}%` : `Bajó un ${Math.abs(porcentajeCambioSemana).toFixed(2)}%`}`,
            incremento: porcentajeCambioSemana > 0 ? `+${Math.ceil(porcentajeCambioSemana)}%` : (porcentajeCambioSemana < 0 ? `${Math.ceil(porcentajeCambioSemana)}%` : `0%`)
          }
        );

        // Filtrar las atenciones por estado
        const atencionesCotizacion = data.filter(doc => doc.state === 'Cotización').length;
        const atencionesSolicitudAtencion = data.filter(doc => doc.state === 'Solicitud de Atención').length;
        const atencionesReservacion = data.filter(doc => doc.state === 'Reservación').length;
        const atencionesCierreFinanciero = data.filter(doc => doc.state === 'Cierre Financiero').length;
        const atencionesFinalizado = data.filter(doc => doc.state === 'Finalizado').length;


        // Crear el gráfico de atenciones por estado
        this.createAtencionesEstadoChart(atencionesCotizacion, atencionesSolicitudAtencion, atencionesReservacion, atencionesCierreFinanciero, atencionesFinalizado);


      });

      // Obtén los datos de atenciones (de la misma manera que lo haces)

      // Agrupación por Mes y Año
      const atencionesPorMesAnio = data.reduce((acc, doc) => {
        const fecha = dayjs(doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000));
        const mesAnio = `${fecha.month() + 1}-${fecha.year()}`;  // Ejemplo: 10-2024 (octubre de 2024)

        if (!acc[mesAnio]) {
          acc[mesAnio] = 0;
        }

        // Sumar las atenciones de cada mes
        acc[mesAnio] += 1;

        return acc;
      }, {});

      // Ordenar los meses por la cantidad de atenciones
      const mejoresTemporadas = Object.entries(atencionesPorMesAnio) as [string, number][]; // assuming the values are numbers
      mejoresTemporadas.sort((a, b) => b[1] - a[1]); // Ordenar de mayor a menor
      mejoresTemporadas.slice(0, 3); // Seleccionar las 3 mejores temporadas

      this.createTopSeasonsChart(mejoresTemporadas);

      console.log('Mejores temporadas (meses con más atenciones):', mejoresTemporadas);




      // Datos para mostrar en el gráfico
      const meses = Object.keys(atencionesPorMesAnio);
      const atencionesMensuales = Object.values(atencionesPorMesAnio);

      // 🔢 Guardar los datos globales
      this.dataOriginal = data;
      this.aniosDisponibles = [...new Set(data.map(doc => {
        const timestamp = doc.lastattention;
        const fecha = timestamp?.toDate
          ? dayjs(timestamp.toDate())
          : dayjs(timestamp?.seconds ? timestamp.seconds * 1000 : null);
        return fecha.year();
      }))].sort((a, b) => b - a);

      // 📆 Gráfico Anual por año seleccionado
      this.actualizarChartPorAnio(this.anioSeleccionado);

      // 📆 Gráfico mensual por año seleccionado
      this.actualizarChartPorAnio(this.anioSeleccionado2);



      // 📊 Gráfico de últimas 4 semanas
      this.filtroSemanal = 'ultimas4';

      this.generarDatosSemanas(data);
      this.semanaLabelsUltimas = [...this.semanaLabelsUltimas4];
      this.semanaDatosUltimas = [...this.semanaDatosUltimas4];
      setTimeout(() => this.renderGraficoSemanalUltimas(), 100);


    });


  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.filtroSemanal === 'ultimas4') {
        this.renderGraficoSemanal();
      }
    }, 100);
  }


  createTopSeasonsChart(mejoresTemporadas: [string, number][]): void {
    let chart: Chart | null = null;
    const ctx = document.getElementById('chartAtencionesPorTemporada') as HTMLCanvasElement;

    // Si el gráfico ya existe, lo destruimos antes de crear uno nuevo
    if (this.chart !== null) {
      this.chart.destroy();
    }

    // Mapeo de número de mes a nombre de mes
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    // Filtrar las temporadas del año 2025
    const temporadas2025 = mejoresTemporadas.filter(item => item[0].includes('2025'));

    // Ordenar las temporadas por el número de atenciones en orden descendente
    temporadas2025.sort((a, b) => b[1] - a[1]);

    // Tomar solo los 3 o 4 meses con más atenciones
    const topSeasons2025 = temporadas2025.slice(0, 4); // Puedes cambiar 4 por 3 si solo quieres los 3 más altos

    // Ordenar por mes dentro de los 3 o 4 meses más altos
    topSeasons2025.sort((a, b) => {
      const [mesA, anioA] = a[0].split('-').map(Number);
      const [mesB, anioB] = b[0].split('-').map(Number);
      if (anioA === anioB) {
        return mesB - mesA;
      }
      return anioB - anioA;
    });

    // Creamos el gráfico
    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: topSeasons2025.map(item => {
          const [mes, anio] = item[0].split('-');
          return `${mes}-${anio}`; // Eje X: mes-año (ejemplo: "10-2024")
        }),
        datasets: [{
          label: 'Atenciones Mensuales',
          data: topSeasons2025.map(item => item[1]),
          backgroundColor: '#009FE3',
          borderRadius: 5,
          hoverBackgroundColor: '#006BB3'
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: '#ffffff' }
          },
          x: {
            ticks: { color: '#ffffff' }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => {
                // Extraemos mes y año del formato "mes-año" del tooltip
                const [mes, anio] = context.label.split('-');
                const nombreMes = meses[parseInt(mes) - 1]; // Convertimos el número a nombre de mes
                return `${nombreMes} ${anio}: ${context.raw} Atenciones`; // Tooltip con el nombre del mes
              }
            },
            bodyFont: {
              size: 12,
              weight: 'bold',
              family: 'Arial',
            },
            titleColor: '#FFFFFF',
            bodyColor: '#FFFFFF',
          },
          datalabels: {
            color: '#ffffff',
            font: {
              weight: 'bold',
              size: 10
            }
          },
          legend: {
            position: 'top',
            labels: {
              boxWidth: 10,
              padding: 15,
            },
            onClick: (event, legendItem) => {
              if (event.native) {
                event.native.stopPropagation();
              }
            }
          }
        }
      }
    });
}


  actualizarGraficoPorAnio(anio: number): void {
    console.log('Año seleccionado:', anio); // Verifica que el año esté correctamente seleccionado

    // Filtrar los datos del año seleccionado
    const datosDelAnio = this.dataOriginal.filter(doc => {
      const fecha = dayjs(doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000));
      return fecha.year() === anio;
    });

    console.log('Datos filtrados:', datosDelAnio); // Verifica que los datos estén filtrados correctamente

    // Si no hay datos para ese año, no actualices el gráfico
    if (datosDelAnio.length === 0) {
      console.log("No se encontraron datos para el año", anio);
      return;
    }

    // Agrupar y ordenar los datos como ya lo tienes
    const atencionesPorMesAnio = datosDelAnio.reduce((acc, doc) => {
      const fecha = dayjs(doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000));
      const mesAnio = `${fecha.month() + 1}-${fecha.year()}`;  // Ejemplo: 10-2024 (octubre de 2024)

      if (!acc[mesAnio]) {
        acc[mesAnio] = 0;
      }

      // Sumar las atenciones de cada mes
      acc[mesAnio] += 1;

      return acc;
    }, {});

    const mejoresTemporadas = Object.entries(atencionesPorMesAnio) as [string, number][];
    mejoresTemporadas.sort((a, b) => b[1] - a[1]); // Ordenar de mayor a menor

    console.log('Mejores temporadas:', mejoresTemporadas); // Verifica que los datos estén correctos

    // Llamar al método para actualizar el gráfico
    this.createTopSeasonsChart(mejoresTemporadas);
  }


  createAtencionesEstadoChart(cotizacion: number, solicitudAtencion: number, reservacion: number, cierreFinanciero: number, finalizado: number): void {
    const ctx = document.getElementById('atencionesEstadoChart') as HTMLCanvasElement;

    new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Cotización', 'Solicitud de Atención', 'Reservación', 'Cierre Financiero', 'Finalizado'],
        datasets: [{
          label: 'Atenciones por Estado',
          data: [cotizacion, solicitudAtencion, reservacion, cierreFinanciero, finalizado],
          backgroundColor: ['#28a745', '#ffc107', '#007bff', '#17a2b8', '#dc3545'],
          hoverBackgroundColor: ['#218838', '#e0a800', '#0056b3', '#138496', '#c82333']
        }]
      },
      options: {
        responsive: true,
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => {
                return `${context.label}: ${context.raw} Atenciones`;
              }
            },
            bodyFont: {
              size: 12,
              weight: 'bold',
              family: 'Arial',
            },
            titleColor: '#FFFFFF',
            bodyColor: '#FFFFFF',
          },
          datalabels: {
            color: '#ffffff', // Cambia el color de los números dentro de las barras a blanco
            font: {
              weight: 'bold',
              size: 10
            }
          },
          legend: {
            position: 'top',
            labels: {
              boxWidth: 10,
              padding: 15,
            },
            onClick: (event, legendItem) => {
              // Aquí corregimos el manejo del evento de leyenda
              // Chart.js pasa un objeto 'event' que no tiene directamente stopPropagation()
              // Para lograr lo que queremos, usamos el evento nativo de JavaScript
              if (event.native) {
                event.native.stopPropagation(); // Detener la propagación solo si es un evento nativo
              }
              // Aquí puedes agregar más lógica si deseas manipular el clic en la leyenda
            },
          }
        }
      }
    });
  }

  actualizarDatos(): void {
    this.actualizarGraficoPorMes1(); // Actualiza el gráfico de Atenciones por Semana
    this.actualizarRanking();
  }

  // Método para actualizar el gráfico de Atenciones por Semana
  actualizarGraficoPorMes1(): void {
    const mesInt = parseInt(this.mesSeleccionado) - 1;
    const primerDiaMes = dayjs().year(this.anioSeleccionado).month(mesInt).startOf('month');
    const ultimoDiaMes = dayjs().year(this.anioSeleccionado).month(mesInt).endOf('month');

    const dataFiltrada = this.dataOriginal.filter(doc => {
      const rawFecha = doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000);
      const fecha = dayjs(rawFecha);
      return rawFecha && fecha.isValid() &&
        fecha.month() === mesInt &&
        fecha.year() === this.anioSeleccionado;
    });

    const semanas = [0, 0, 0, 0];
    dataFiltrada.forEach(doc => {
      const fecha = dayjs(doc.lastattention?.toDate() || new Date(doc.lastattention?.seconds * 1000));
      const semana = Math.min(Math.floor((fecha.date() - 1) / 7), 3);
      semanas[semana]++;
    });

    this.semanaLabelsPorMes = semanas.map((_, i) => `Semana ${i + 1}`);
    this.semanaDatosPorMes = semanas;
    this.totalAtencionesPorMes = dataFiltrada.length;

    this.totalAtencionesPorAnio = dataFiltrada.length;

    this.renderGraficoSemanalPorMes();
  }


  // Método para actualizar el ranking de atenciones
  actualizarRanking(): void {
    this.firebaseService.getAttentions$().subscribe((data: any[]) => {
      const mesRankingSeleccionado = this.mesRankingSeleccionado;
      const anioRankingSeleccionado = this.anioRankingSeleccionado;

      // Filtramos las atenciones que corresponden al mes y año seleccionados
      const atencionesMes = data.filter(doc => {
        const fechaAtencion = dayjs(doc.lastattention?.toDate());
        return fechaAtencion.month() + 1 === parseInt(mesRankingSeleccionado) && fechaAtencion.year() === anioRankingSeleccionado

          ;
      });

      // Agrupar las atenciones por contador y contar las atenciones de cada uno
      const contadorAtenciones = atencionesMes.reduce((acc, doc) => {
        const contadorNombre = doc.counter?.names || 'Sin contador';  // Nombre del contador
        const contadorCodigo = doc.counter?.code || 'Sin código';     // Código del contador
        const contadorActualNombre = doc.counteractual?.names || 'Sin contador actual';
        const contadorAsignNombre = doc.counterasign?.names || 'Sin contador asignado';

        const uniqueId = `${doc.applicant?.code}-${doc.lastattention?.toDate()}`;

        if (!acc[contadorNombre]) {
          acc[contadorNombre] = {
            atenciones: new Set(),
            contadorCodigo,
            contadorActualNombre,
            contadorAsignNombre
          };
        }

        acc[contadorNombre].atenciones.add(uniqueId);

        return acc;
      }, {});

      this.ranking = Object.keys(contadorAtenciones).map(nombre => ({
        nombre,
        atenciones: contadorAtenciones[nombre].atenciones.size,
        descripcion: `Contador: ${contadorAtenciones[nombre].contadorCodigo}, Actual: ${contadorAtenciones[nombre].contadorActualNombre}, Asignado: ${contadorAtenciones[nombre].contadorAsignNombre}`
      }));

      this.ranking.sort((a, b) => b.atenciones - a.atenciones);
    });
  }

  // Método que se llama cuando el mes seleccionado cambia
  onMonthChange(): void {
    this.actualizarRanking();
  }


  // Obtener datos del mes anterior
  getPreviousMonthData(data: any[]) {
    const lastMonthDate = dayjs().subtract(1, 'month').startOf('month');
    const startOfLastMonth = lastMonthDate.toDate();
    const endOfLastMonth = lastMonthDate.endOf('month').toDate();

    const atencionesMesAnterior = data.filter(doc => {
      const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
      const fecha = dayjs(rawFecha);
      return fecha.isBetween(startOfLastMonth, endOfLastMonth, null, '[]');
    }).length;

    this.totalAtencionesMesAnterior = atencionesMesAnterior;

    // Calcular el progreso
    this.calculateProgress(atencionesMesAnterior);
  }

  calculateProgress(lastMonthData: number) {
    const progreso = ((this.totalAtenciones - lastMonthData) / lastMonthData) * 100;

    // Añadir la tarjeta de "Progreso"
    this.kpiCards.push({
      icon: 'bi-arrow-up-circle',  // Icono de progreso
      titulo: 'Progreso',
      valor: parseFloat(progreso.toFixed(2)),
      percent: progreso,
      color: this.getColor(progreso),
      clase: 'azul-mqv',
      mostrarGrafico: false
    });
  }



  // Función para generar el PDF
  generatePDF() {
    const doc = new jsPDF();

    // Título del reporte
    doc.setFontSize(18);
    doc.text('Reporte de Atenciones', 20, 20);

    // Agregar contenido adicional (resumen)
    doc.setFontSize(12);
    doc.text(`Total Atenciones: ${this.totalAtenciones}`, 20, 30);
    doc.text(`Clientes Atendidos: ${this.clientesAtendidos}`, 20, 40);
    doc.text(`Monto Total Atención: S/ ${this.montoTotalAtencion}`, 20, 50);
    doc.text(`Reservas Confirmadas: ${this.reservasConfirmadas}`, 20, 60);

    // Esperar un momento antes de capturar el gráfico
    setTimeout(() => {
      const chartCanvas = document.getElementById('chartMensual') as HTMLCanvasElement;
      if (chartCanvas) {
        const imgData = chartCanvas.toDataURL('image/png');
        doc.addImage(imgData, 'PNG', 20, 70, 180, 100);
      }

      // Guardar el PDF
      doc.save('reporte_atenciones.pdf');
    }, 500); // Ajusta el tiempo si es necesario
  }


  actualizarDetalleSemana() {
    console.log('Semana seleccionada:', this.semanaSeleccionada);
    // Puedes agregar lógica para actualizar gráficos o vistas aquí.
  }

  formatVentas(ventas: number): string {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 0
    }).format(ventas);
  }

  formatPorcentaje = (percent: number): string => {
    return `${Math.round(percent)}%`;
  };

  actualizarChartPorAnio(anio: number): void {
    const datosDelAnio = this.dataOriginal.filter(doc => {
      const fecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
      return dayjs(fecha).year() === anio;
    });

    const atencionesMensuales = Array(12).fill(0);

    datosDelAnio.forEach(doc => {
      const fecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
      const mes = dayjs(fecha).month(); // 0-11
      atencionesMensuales[mes]++;
    });

    this.cargarGraficoMensual(atencionesMensuales);
  }


  cargarGraficoMensual(datos: number[]): void {
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const ctx = document.getElementById('chartMensual') as HTMLCanvasElement;

    if (this.chartMensual) this.chartMensual.destroy();

    this.chartMensual = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: meses,
        datasets: [{
          label: 'Atenciones',
          data: datos,
          backgroundColor: '#009FE3',  // celeste con opacidad
          borderRadius: 5,
          hoverBackgroundColor: ' rgba(246, 251, 253, 0.83)' // en hover se vuelve sólido
        }]
      },
      options: {
        responsive: true,
        plugins: {
          tooltip: {
            intersect: false,  // Asegura que el tooltip se active aunque no haya barras visibles
            mode: 'index',     // Hace que el tooltip se active sobre las etiquetas del eje X
            callbacks: {
              label: (context) => {
                // Si no hay atenciones, muestra "0 Atenciones" en el tooltip
                const atenciones = context.parsed.y !== undefined && context.parsed.y !== null ? context.parsed.y : 0;
                return `Atenciones: ${atenciones}`; // Muestra "0 Atenciones" si no hay datos
              }
            }
          },
          legend: { display: false },
          datalabels: {
            color: '#ffffff', // Cambia el color de los números dentro de las barras a blanco
            font: {
              weight: 'bold',
              size: 10
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0,
              color: '#ffffff'
            }
          },
          x: {
            ticks: {
              color: '#ffffff' // Meses del eje X en blanco
            },
            grid: {
              color: '#1c2a3a' // Líneas más suaves para el grid
            }
          }
        }
      }
    });
  }

  // Cargar los datos para los últimos 4 meses desde Firebase
  generarDatosUltimos4Meses(data: any[]): void {
    const ahora = dayjs(); // fecha actual
    this.semanaLabelsUltimos4Meses = [];
    this.semanaDatosUltimos4Meses = [];

    for (let i = 3; i >= 0; i--) {
      const inicio = ahora.subtract(i, 'month').startOf('month');
      const fin = ahora.subtract(i, 'month').endOf('month');

      // Filtra las atenciones que están dentro del rango de fechas para cada mes
      const count = data.filter(doc => {
        const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        const fecha = dayjs(rawFecha);
        return rawFecha && fecha.isValid() && fecha.isBetween(inicio, fin, null, '[]');
      }).length;

      // Etiqueta con el mes y su rango de fechas
      const etiqueta = `Mes ${4 - i} (${inicio.format('MMM')} – ${fin.format('MMM')})`;
      this.semanaLabelsUltimos4Meses.push(etiqueta);
      this.semanaDatosUltimos4Meses.push(count);
    }

    // Llamar a la función para renderizar el gráfico con los datos
    this.renderGraficoMensualUltimos4Meses();
  }

  // Renderizar el gráfico para los últimos 4 meses
  renderGraficoMensualUltimos4Meses(): void {
    if (this.chartAtencionesUltimos4Meses) {
      this.chartAtencionesUltimos4Meses.destroy();  // Elimina el gráfico anterior si existe
    }

    const ctx = (document.getElementById('chartAtencionesUltimos4Meses') as HTMLCanvasElement).getContext('2d');

    this.chartAtencionesUltimos4Meses = new Chart(ctx!, {
      type: 'bar', // Tipo de gráfico (barras)
      data: {
        labels: this.semanaLabelsUltimos4Meses.map((label, index) => `Mes0${index + 1}`),  // Etiquetas del eje X en formato "S01", "S02", etc.
        datasets: [{
          label: 'Atenciones',
          data: this.semanaDatosUltimos4Meses,  // Los datos de las atenciones por mes
          backgroundColor: '#009FE3',
          borderRadius: 5,
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            min: 0,
            max: 200,
            ticks: {
              stepSize: 20,
              color: '#fff'
            },
            title: {
              display: true,
              text: 'Número de Atenciones',
              color: '#fff'
            }
          },
          x: {
            ticks: { color: '#fff' }
          }
        },
        plugins: {
          legend: { display: false },  // Ocultar leyenda
          datalabels: {
            color: '#ffffff',
            anchor: 'end',
            align: 'end'
          },
          tooltip: {
            intersect: false,  // Permite que el tooltip se active aunque no haya barras visibles
            mode: 'index',     // Hace que el tooltip se active sobre las etiquetas del eje X
            callbacks: {
              label: (tooltipItem) => {
                const weekIndex = tooltipItem.dataIndex;
                const fullLabel = this.semanaLabelsUltimos4Meses[weekIndex] || `Semana ${weekIndex + 1} desconocida`; // Si no existe la etiqueta, mostramos una por defecto
                const atenciones = tooltipItem.raw !== undefined && tooltipItem.raw !== null ? tooltipItem.raw : 0; // Si no hay atenciones, mostramos 0
                return `${fullLabel}: ${atenciones} Atenciones`; // Mostramos la etiqueta y las atenciones
              }
            }
          }
        }
      }
    });
  }



  actualizarFiltroSemanal(): void {
    if (this.filtroSemanal === 'ultimas4') {
      // Generar los datos para las últimas 4 semanas
      this.generarDatosSemanas(this.dataOriginal);

      // Copiar los datos a las variables que se usan en el gráfico
      this.semanaLabelsUltimas = [...this.semanaLabelsUltimas4];
      this.semanaDatosUltimas = [...this.semanaDatosUltimas4];

      // Llamar al render del gráfico para las últimas 4 semanas
      setTimeout(() => this.renderGraficoSemanalUltimas(), 100);
    } else if (this.filtroSemanal === 'ultimos4Meses') {
      // Generar los datos para los últimos 4 meses
      this.generarDatosMeses(this.dataOriginal);

      // Asegurarse de que las variables del gráfico de los meses estén correctas
      this.semanaLabelsUltimas = [...this.semanaLabelsUltimos4Meses];
      this.semanaDatosUltimas = [...this.semanaDatosUltimos4Meses];

      // Llamar al render del gráfico para los últimos 4 meses
      setTimeout(() => this.renderGraficoMensualUltimos4Meses(), 100); // Usar el nombre correcto de la función
    }
  }



  generarDatosMeses(data: any[]): void {
    const ahora = dayjs(); // fecha actual
    this.semanaLabelsUltimos4Meses = [];
    this.semanaDatosUltimos4Meses = [];

    for (let i = 3; i >= 0; i--) {
      const inicio = ahora.subtract(i, 'month').startOf('month');
      const fin = ahora.subtract(i, 'month').endOf('month');

      const count = data.filter(doc => {
        const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        if (!rawFecha || isNaN(rawFecha.getTime())) return false;
        const fecha = dayjs(rawFecha);
        return fecha.isBetween(inicio, fin, null, '[]');
      }).length;

      // Etiqueta con rango real de fechas
      const etiqueta = `Mes ${4 - i} (${inicio.format('MMM')} – ${fin.format('MMM')})`;
      this.semanaLabelsUltimos4Meses.push(etiqueta);
      this.semanaDatosUltimos4Meses.push(count);
    }
  }

  renderGraficoSemanalUltimosMeses(): void {
    const canvas = document.getElementById('chartAtenciones1') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    new Chart(ctx!, {
      type: 'bar', // o 'line' según prefieras
      data: {
        labels: this.semanaLabelsUltimos4Meses,
        datasets: [{
          label: 'N° de Atenciones',
          data: this.semanaDatosUltimos4Meses,
          backgroundColor: '#009FE3',
          borderRadius: 5
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            min: 0,
            max: 100,
            ticks: {
              stepSize: 20,
              color: '#fff'
            },
            title: {
              display: true,
              text: 'Número de Atenciones',
              color: '#fff'
            }
          },
          x: {
            ticks: {
              color: '#ffffff'
            }
          }
        },
        responsive: true
      }
    });
  }

  generarDatosSemanas(data: any[]): void {
    const ahora = dayjs(); // fecha actual
    this.semanaLabelsUltimas4 = [];
    this.semanaDatosUltimas4 = [];

    for (let i = 3; i >= 0; i--) {
      const inicio = ahora.subtract(i, 'week').startOf('week');
      const fin = ahora.subtract(i, 'week').endOf('week');

      const count = data.filter(doc => {
        const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        if (!rawFecha || isNaN(rawFecha.getTime())) return false;
        const fecha = dayjs(rawFecha);
        return fecha.isBetween(inicio, fin, null, '[]');
      }).length;

      // Etiqueta con rango real de fechas
      const etiqueta = `Semana ${4 - i} (${inicio.format('D MMM')} – ${fin.format('D MMM')})`;
      this.semanaLabelsUltimas4.push(etiqueta);
      this.semanaDatosUltimas4.push(count);
    }
  }

  renderGraficoMensual(): void {
    if (this.chartAtencionesMensual) {
      this.chartAtencionesMensual.destroy();  // Elimina el gráfico anterior
    }

    const canvas = document.getElementById('chartAtencionesMensual') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    this.chartAtencionesMensual = new Chart(ctx!, {
      type: 'bar',  // Tipo de gráfico
      data: {
        labels: this.semanaLabelsUltimos4Meses,  // Las etiquetas de los meses
        datasets: [{
          label: 'N° de Atenciones',
          data: this.semanaDatosUltimos4Meses,  // Los datos de las atenciones para esos meses
          backgroundColor: '#009FE3',
          borderRadius: 5
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            min: 0,
            ticks: { color: '#ffffff' },
            title: { display: true, text: 'N° de Atenciones', color: '#ffffff' }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  renderGraficoSemanal(): void {
    if (this.chartAtenciones) {
      this.chartAtenciones.destroy();
    }

    const canvas = document.getElementById('chartAtenciones') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    this.chartAtenciones = new Chart(ctx!, {
      type: 'bar',
      data: {
        labels: this.semanaLabels,
        datasets: [
          {
            label: 'N° de Atenciones',
            data: this.semanaDatos,
            backgroundColor: '#009fe3',
            borderRadius: 5
          }
        ]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            max: 140,
            ticks: {
              stepSize: 20,
              color: '#ffffff'
            },
            title: {
              display: true,
              text: 'N° de Atenciones',
              color: '#ffffff'
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          datalabels: {
            anchor: 'end',
            align: 'end',
            color: '#ffffff',
            font: {
              weight: 'bold' as const
            },
            formatter: function (value: any) {
              return `${value}`;
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  obtenerSemanasPorMes(mes: string): { label: string, total: number }[] {
    // Simulación, deberías adaptar a tu fuente real (Firebase, etc.)
    if (mes === '2024-06') {
      return [
        { label: 'Semana 1 (Jun)', total: 20 },
        { label: 'Semana 2 (Jun)', total: 34 },
        { label: 'Semana 3 (Jun)', total: 56 },
        { label: 'Semana 4 (Jun)', total: 48 }
      ];
    } else if (mes === '2024-07') {
      return [
        { label: 'Semana 1 (Jul)', total: 30 },
        { label: 'Semana 2 (Jul)', total: 62 },
        { label: 'Semana 3 (Jul)', total: 51 },
        { label: 'Semana 4 (Jul)', total: 39 }
      ];
    }

    return [];
  }

  actualizarGraficoPorMes(): void {
    if (!this.anioSeleccionado || !this.mesSeleccionado) return;

    const mesInt = parseInt(this.mesSeleccionado) - 1;
    const primerDiaMes = dayjs().year(this.anioSeleccionado).month(mesInt).startOf('month');
    const ultimoDiaMes = dayjs().year(this.anioSeleccionado).month(mesInt).endOf('month');

    // Filtra los datos REALES del mes
    const dataFiltrada = this.dataOriginal.filter(doc => {
      const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
      const fecha = dayjs(rawFecha);
      return rawFecha && fecha.isValid() &&
        fecha.month() === mesInt &&
        fecha.year() === this.anioSeleccionado;
    });

    // Preparar semanas y contar atenciones REALES por semana
    const semanas: { label: string; total: number }[] = [];
    let inicio = primerDiaMes;

    while (inicio.isSameOrBefore(ultimoDiaMes)) {
      const fin = inicio.add(6, 'day').isAfter(ultimoDiaMes) ? ultimoDiaMes : inicio.add(6, 'day');

      const totalSemana = dataFiltrada.filter(doc => {
        const rawFecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        const fecha = dayjs(rawFecha);
        return fecha.isSameOrAfter(inicio, 'day') && fecha.isSameOrBefore(fin, 'day');
      }).length;

      semanas.push({
        label: `Semana ${semanas.length + 1} (${inicio.format('D')}–${fin.format('D MMM')})`,
        total: totalSemana
      });

      inicio = fin.add(1, 'day');
    }

    // Datos para el gráfico
    this.semanaLabelsPorMes = semanas.map(s => s.label);
    this.semanaDatosPorMes = semanas.map(s => s.total);
    this.totalAtencionesPorMes = dataFiltrada.length;

    this.renderGraficoSemanalPorMes();
  }



  renderGraficoSemanalPorMes(): void {
    if (this.chartAtencionesPorMes) {
      this.chartAtencionesPorMes.destroy();
    }

    const canvas = document.getElementById('chartAtencionesPorMes') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    this.chartAtencionesPorMes = new Chart(ctx!, {
      type: 'bar',
      data: {
        labels: this.semanaLabelsPorMes.map((label, index) => `S0${index + 1}`), // Cambiar a "S1", "S2", etc.
        datasets: [{
          label: 'N° de Atenciones',
          data: this.semanaDatosPorMes,
          backgroundColor: '#009fe3',
          borderRadius: 5
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            min: 0,
            max: 100,
            ticks: {
              color: '#ffffff',
              stepSize: 10
            },
            title: {
              display: true,
              text: 'N° de Atenciones',
              color: '#ffffff'
            }
          },
          x: {
            ticks: { color: '#ffffff' }
          }
        },
        plugins: {
          legend: { display: false },
          datalabels: {
            color: '#ffffff',
            anchor: 'end',
            align: 'end',
            font: { weight: 'bold' },
            formatter: (value: any) => `${value}`
          },
          tooltip: {
            intersect: false,  // Permite que el tooltip se active incluso cuando no hay barras visibles
            mode: 'index',     // Hace que el tooltip se active sobre las etiquetas del eje X
            callbacks: {
              label: (tooltipItem) => {
                const weekIndex = tooltipItem.dataIndex;
                const fullLabel = this.semanaLabelsPorMes[weekIndex] || `Semana ${weekIndex + 1} desconocida`; // Si no existe la etiqueta, mostramos una por defecto
                const atenciones = tooltipItem.raw !== undefined && tooltipItem.raw !== null ? tooltipItem.raw : 0; // Si no hay atenciones, mostramos 0
                return `${fullLabel}: ${atenciones} Atenciones`; // Muestra la etiqueta y las atenciones
              }
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });

  }

  renderGraficoSemanalUltimas(): void {
    if (this.chartAtencionesUltimas) {
      this.chartAtencionesUltimas.destroy();  // Elimina el gráfico anterior si existe
    }

    const canvas = document.getElementById('chartAtenciones1') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');

    this.chartAtencionesUltimas = new Chart(ctx!, {
      type: 'bar', // Tipo de gráfico (barras)
      data: {
        labels: this.semanaLabelsUltimas4.map((label, index) => `S0${index + 1}`),  // Etiquetas del eje X en formato "S01", "S02", etc.
        datasets: [{
          label: 'N° de Atenciones',
          data: this.semanaDatosUltimas4,    // Los datos de las atenciones por semana
          backgroundColor: '#009fe3',
          borderRadius: 5
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            min: 0,          // Mínimo valor del eje Y
            max: 100,         // Máximo valor del eje Y
            ticks: {
              stepSize: 10,   // Salto de 5 en 5
              color: '#ffffff'
            },
            title: {
              display: true,
              text: 'N° de Atenciones',
              color: '#ffffff'
            }
          },
          x: {
            ticks: { color: '#ffffff' }
          }
        },
        plugins: {
          legend: { display: false },
          datalabels: {
            color: '#ffffff',
            anchor: 'end',
            align: 'end',
            font: { weight: 'bold' },
            formatter: (value: any) => `${value}` // Formato del valor en las barras
          },
          tooltip: {
            intersect: false,  // Asegura que el tooltip se active aunque no haya barras visibles
            mode: 'index',     // Hace que el tooltip se active sobre las etiquetas del eje X
            callbacks: {
              label: (tooltipItem) => {
                const weekIndex = tooltipItem.dataIndex;
                const fullLabel = this.semanaLabelsUltimas4[weekIndex] || `Semana ${weekIndex + 1} desconocida`; // Si no existe la etiqueta, mostramos una por defecto
                const atenciones = tooltipItem.raw !== undefined && tooltipItem.raw !== null ? tooltipItem.raw : 0; // Si no hay atenciones, mostramos 0
                return `${fullLabel}: ${atenciones} Atenciones`; // Muestra la etiqueta y las atenciones
              }
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  renderChart() {
    const canvas = document.getElementById('chartSemana') as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (this.chartSemanal) {
      this.chartSemanal.destroy();
    }

    this.chartSemanal = new Chart(ctx!, {
      type: 'bar',
      data: {
        labels: this.semanaLabels,
        datasets: [{
          label: 'Atenciones por Semana',
          data: this.semanaDatos,
          backgroundColor: '#009fe3',
          borderRadius: 6,
          barThickness: 50
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `${context.raw} atenciones`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'N° de Atenciones',
              color: '#ffffff'
            }
          }
        }
      }
    });
  }

  generarDatosUltimasSemanas(): void {
    const ahora = dayjs();
    this.semanaLabelsUltimas4 = [];
    this.semanaDatosUltimas4 = [];

    for (let i = 3; i >= 0; i--) {
      const inicio = ahora.subtract(i, 'week').startOf('week');
      const fin = ahora.subtract(i, 'week').endOf('week');

      const count = this.dataOriginal.filter(doc => {
        const raw = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
        const fecha = dayjs(raw);
        return fecha.isAfter(inicio) && fecha.isBefore(fin);
      }).length;

      const label = `Semana ${4 - i} (${inicio.format('MMM')})`;
      this.semanaLabelsUltimas4.push(label);
      this.semanaDatosUltimas4.push(count);
    }
  }

  generarDatosPorMes(): void {
    this.semanaLabelsPorMes = [];
    this.semanaDatosPorMes = [];

    const datosFiltrados = this.dataOriginal.filter(doc => {
      const fecha = doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000);
      return (
        dayjs(fecha).month() + 1 === Number(this.mesSeleccionado) &&
        dayjs(fecha).year() === this.anioSeleccionado
      );
    });

    const semanas = [0, 0, 0, 0];

    datosFiltrados.forEach(doc => {
      const fecha = dayjs(doc.lastattention?.toDate?.() || new Date(doc.lastattention?.seconds * 1000));
      const semana = Math.min(Math.floor((fecha.date() - 1) / 7), 3);
      semanas[semana]++;
    });

    for (let i = 0; i < 4; i++) {
      this.semanaLabelsPorMes.push(`Semana ${i + 1} (${this.obtenerNombreMes(this.mesSeleccionado)})`);
      this.semanaDatosPorMes.push(semanas[i]);
    }
  }

  renderGraficoUltimasSemanas(): void {
    if (this.chartAtencionesUltimas4) this.chartAtencionesUltimas4.destroy();
    const ctx = (document.getElementById('chartAtencionesUltimas4') as HTMLCanvasElement).getContext('2d');

    this.chartAtencionesUltimas4 = new Chart(ctx!, {
      type: 'bar',
      data: {
        labels: this.semanaLabelsUltimas4,
        datasets: [{
          label: 'Atenciones',
          data: this.semanaDatosUltimas4,
          backgroundColor: '#009FE3'
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: '#fff' },
            title: { display: true, text: 'N° de Atenciones', color: '#fff' }
          },
          x: {
            ticks: { color: '#fff' }
          }
        },
        plugins: {
          legend: { display: false },
          datalabels: {
            color: '#ffffff',
            anchor: 'end',
            align: 'end'
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  renderGraficoPorMes(): void {
    if (this.chartAtencionesPorMes) this.chartAtencionesPorMes.destroy();
    const ctx = (document.getElementById('chartAtencionesPorMes') as HTMLCanvasElement).getContext('2d');

    this.chartAtencionesPorMes = new Chart(ctx!, {
      type: 'bar',
      data: {
        labels: this.semanaLabelsPorMes,
        datasets: [{
          label: 'Atenciones',
          data: this.semanaDatosPorMes,
          backgroundColor: '#009FE3'
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: '#fff' },
            title: { display: true, text: 'N° de Atenciones', color: '#fff' }
          },
          x: {
            ticks: { color: '#fff' }
          }
        },
        plugins: {
          legend: { display: false },
          datalabels: {
            color: '#ffffff',
            anchor: 'end',
            align: 'end'
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }

  renderChartAtenciones1(): void {
    const canvas = document.getElementById('chartAtenciones1') as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.chartAtenciones1) {
      this.chartAtenciones1.destroy();
    }

    this.chartAtenciones1 = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: this.semanaLabelsUltimas4, // 🟢 Usamos las correctas
        datasets: [{
          label: 'Atenciones',
          data: this.semanaDatosUltimas4, // 🟢 Usamos las correctas
          backgroundColor: '#009FE3',
          borderRadius: 5,
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            display: false
          },
          datalabels: {
            color: '#fff',
            anchor: 'end',
            align: 'top',
            font: {
              weight: 'bold'
            },
            formatter: (value: number) => value
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 10,
              color: '#ffffff'
            },
            title: {
              display: true,
              text: 'N° de Atenciones',
              color: '#ffffff'
            }
          },
          x: {
            ticks: {
              color: '#ffffff'
            }
          }
        }
      },
      plugins: [ChartDataLabels]
    });
  }


  obtenerNombreMes(valor: string): string {
    const mes = this.mesesDisponibles.find(m => m.value === valor);
    return mes?.label || '';
  }

  getColor(valor: number): string {
    if (valor >= 100) return '#009fe3';      // Verde
    if (valor >= 75) return '#009fe3';       // Azul MQV
    if (valor >= 50) return '#009fe3';       // Amarillo
    return '#009fe3';                        // Rojo
  }

}

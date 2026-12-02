import {createRumboWorker} from './worker.js';
import {loadCareers,loadSamples} from '../../src/orientador/model.ts';
import careerCsv from '../../src/orientador/data/manantial-carreras.csv';
import profileCsv from '../../src/orientador/data/manantial-perfiles.csv';

export default createRumboWorker({careers:loadCareers(careerCsv),profiles:loadSamples(profileCsv)});

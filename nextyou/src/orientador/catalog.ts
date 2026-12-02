import careersCsv from './data/manantial-carreras.csv?raw';
import profilesCsv from './data/manantial-perfiles.csv?raw';
import { loadCareers,loadSamples } from './model.ts';
export const careers=loadCareers(careersCsv);
export const samples=loadSamples(profilesCsv);

/** Public application settings. Never place credentials or personal data here. */
export const APP_REPOSITORY = 'thassiogrisolia/Career-Lab';
export const DATA_REPOSITORY = 'thassiogrisolia/Career-Lab-Data';
export const APP_VERSION = '1.10.2';
export const APP_AUTHOR = 'Thassio Grisólia';
export function isPrivateDataRepository(meta:{private?:boolean;full_name?:string;archived?:boolean}):boolean{
 return meta.private===true && meta.full_name?.toLowerCase()===DATA_REPOSITORY.toLowerCase() && meta.archived!==true;
}
export function isVaultPath(path:string):boolean{
 return /^vault\/(?:manifest\.json|access-key\.json|sync-request\.json|sync-status\.json|queue-request\.json|queue-status\.json|documents\/\d{4}\/[a-f0-9]{64}\.bin|school-documents\/[a-f0-9]{64}\.bin)$/.test(path);
}

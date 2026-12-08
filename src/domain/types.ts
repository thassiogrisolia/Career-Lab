export type CourseStatus='Interesse'|'Inscrito'|'Em andamento'|'Concluído'|'Pendente de revisão';
export type Track='TIC'|'Rodovias'|'Aleatória'|'Acadêmico';
export type Course={track?:Track;radarId?:string;studyTracked?:boolean;rhStatus?:'Pendente'|'Enviado'|'Não se aplica';rhSentOn?:string;id:string;title:string;category:string;institution:string;completedOn:string;minutes:number;expiresOn:string;renewalId:string;kind:'Individual'|'Trilha agregada'|'Ministrado';status:CourseStatus;verification:string;notes:string;investment:number;validationUrl:string;docIds:string[]};
export type Certificate={id:string;name:string;year:string;mime:string;size:number;path:string;courseId:string;verification:string;validationUrl:string;method:string;checkedOn:string;signature:string;notes:string};
export type RadarItem={catalogRevision?:number;sourceCheckedOn?:string;directUrl?:boolean;durationVerified?:boolean;availability?:'Gratuito confirmado'|'A confirmar';id:string;title:string;institution:string;track:Track;minutes:number|null;url:string;credential:string;status:CourseStatus;notes:string};
export type Profile={name:string;title:string;company:string;education:string;about:string;projects:string};
export type State={schema:1;profile:Profile;courses:Course[];docs:Certificate[];radar:RadarItem[];agenda:Record<string,number>;updatedAt:string;excludedDocs?:Certificate[];excludedCourses?:Course[];reviewLog?:{at:string;action:string;source:Course;targetId?:string}[]};
export type Envelope={version:1;salt:string;iv:string;data:string};

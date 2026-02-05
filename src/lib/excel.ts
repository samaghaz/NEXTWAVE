
import * as XLSX from 'xlsx';
import { Employee, WorkflowStage } from './data';

interface ExcelRow {
    'First Name'?: string;
    'Second Name'?: string;
    'Third Name'?: string;
    firstname?: string;
    secondname?: string;
    thirdname?: string;
    'Email Address'?: string;
    Email?: string;
    email?: string;
    'Position / Role'?: string;
    Position?: string;
    Role?: string;
    role?: string;
    'Start Date'?: string | number;
    startdate?: string | number;
    Nationality?: string;
    nationality?: string;
    'Date of Birth'?: string | number;
    Birthday?: string;
    birthday?: string;
    'Phone Number'?: string;
    phone?: string;
    Name?: string;
    name?: string;
}

export const parseEmployeesFromExcel = async (file: File, stages: WorkflowStage[]): Promise<Employee[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const jsonData = XLSX.utils.sheet_to_json<ExcelRow>(worksheet);

                const employees: Employee[] = jsonData.map((row, index) => {
                    const firstName = row['First Name'] || row.firstname || '';
                    const secondName = row['Second Name'] || row.secondname || '';
                    const thirdName = row['Third Name'] || row.thirdname || '';
                    const fullName = `${firstName} ${secondName} ${thirdName}`.trim();

                    const email = row['Email Address'] || row.Email || row.email || '';
                    const role = row['Position / Role'] || row.Position || row.Role || row.role || 'New Hire';

                    let startDateValue = row['Start Date'] || row.startdate || new Date().toISOString().split('T')[0];
                    let startDate: string;
                    if (typeof startDateValue === 'number') {
                        // Excel serial date: 25569 is Unix epoch 1970-01-01
                        startDate = new Date((startDateValue - 25569) * 86400 * 1000).toISOString().split('T')[0];
                    } else {
                        startDate = String(startDateValue);
                    }

                    const nationality = row.Nationality || row.nationality || '';

                    let birthdayValue = row['Date of Birth'] || row.Birthday || row.birthday || '';
                    let birthday: string;
                    if (typeof birthdayValue === 'number') {
                        birthday = new Date((birthdayValue - 25569) * 86400 * 1000).toISOString().split('T')[0];
                    } else {
                        birthday = String(birthdayValue);
                    }

                    const phoneNumber = row['Phone Number'] || row.phone || '';

                    return {
                        id: `emp-excel-${Date.now()}-${index}`,
                        name: fullName || row.Name || row.name || 'Unknown',
                        email,
                        role,
                        startDate,
                        currentStageId: stages.length > 0 ? stages[0].id : '',
                        progress: [],
                        personalInfo: {
                            firstName,
                            secondName,
                            thirdName,
                            birthday,
                            nationality,
                            phoneNumber,
                            email
                        }
                    };
                });

                resolve(employees);
            } catch (error) {
                reject(error);
            }
        };

        reader.onerror = (error) => {
            reject(error);
        };

        reader.readAsArrayBuffer(file);
    });
};

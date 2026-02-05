
export type Role = 'HR' | 'EMPLOYEE';
import { DataService, Employee } from './data';

export interface User {
    id: string;
    username: string;
    name: string;
    role: Role;
    avatar?: string;
}

// Mock Database
const MOCK_USERS: User[] = [
    {
        id: 'hr-1',
        username: 'hr_admin',
        name: 'HR Admin',
        role: 'HR',
        avatar: ''
    },
    {
        id: 'emp-1',
        username: 'john_doe',
        name: 'John Doe',
        role: 'EMPLOYEE',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'
    }
];

export const AuthService = {
    login: async (username: string, role: string): Promise<{ success: boolean; user?: User; error?: string }> => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));

        // First check mock users
        let user = MOCK_USERS.find(u => u.username === username && u.role.toLowerCase() === role.toLowerCase());

        // Then check persisted employees if role is EMPLOYEE
        if (!user && role.toLowerCase() === 'employee') {
            const employees = await DataService.getEmployees();
            const emp = employees.find((e: Employee) => e.name.toLowerCase().replace(/\s+/g, '_') === username.toLowerCase());
            if (emp) {
                user = {
                    id: emp.id,
                    username: emp.name.toLowerCase().replace(/\s+/g, '_'),
                    name: emp.name,
                    role: 'EMPLOYEE'
                };
            }
        }

        if (user) {
            return { success: true, user };
        }

        return { success: false, error: 'Invalid credentials or role mismatch' };
    },

    loginById: async (id: string): Promise<{ success: boolean; user?: User; error?: string }> => {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const employees = await DataService.getEmployees();
        const emp = employees.find((e: Employee) => e.id === id);

        if (emp) {
            return {
                success: true,
                user: {
                    id: emp.id,
                    username: emp.name.toLowerCase().replace(/\s+/g, '_'),
                    name: emp.name,
                    role: 'EMPLOYEE'
                }
            };
        }

        return { success: false, error: 'Employee not found' };
    },

    getUser: (id: string) => MOCK_USERS.find(u => u.id === id),
};

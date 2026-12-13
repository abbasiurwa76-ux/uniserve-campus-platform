import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import dataSource from '../data-source';
import {
  User,
  Department,
  Facility,
  Complaint,
  Booking,
  MaintenanceRequest,
} from '../entities';
import { UserRole, ComplaintStatus, Priority, BookingStatus, MaintenanceStatus } from '../../common/enums';

async function seed() {
  try {
    await dataSource.initialize();
    console.log('Data Source initialized for seeding');

    // Clear existing data
    await dataSource.query('TRUNCATE TABLE users, departments, facilities, complaints, bookings, maintenance_requests CASCADE');

    const hashedPassword = await bcrypt.hash('password123', 10);

    // Create Departments
    const departments = await dataSource.manager.save(Department, [
      { name: 'IT Department', description: 'Information Technology Services', email: 'it@uniserve.edu', phone: '051-1234567' },
      { name: 'Maintenance', description: 'Facility Maintenance and Repairs', email: 'maintenance@uniserve.edu', phone: '051-1234568' },
      { name: 'Administration', description: 'Administrative Services', email: 'admin@uniserve.edu', phone: '051-1234569' },
      { name: 'Transport', description: 'Campus Transportation', email: 'transport@uniserve.edu', phone: '051-1234570' },
      { name: 'Security', description: 'Campus Security Services', email: 'security@uniserve.edu', phone: '051-1234571' },
    ]);
    console.log(`Created ${departments.length} departments`);

    // Create Users (15+ users across all roles)
    const users: User[] = await dataSource.manager.save(User, [
      // Admin
      { name: 'Admin User', email: 'admin@uniserve.edu', password: hashedPassword, role: UserRole.ADMIN, isActive: true },
      // IT Department Officers
      { name: 'Ali Khan', email: 'ali.khan@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[0].id, isActive: true },
      { name: 'Sara Ahmed', email: 'sara.ahmed@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[0].id, isActive: true },
      // Maintenance Officers
      { name: 'Hassan Ali', email: 'hassan.ali@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[1].id, isActive: true },
      // Faculty
      { name: 'Dr. Fatima Noor', email: 'fatima.noor@uniserve.edu', password: hashedPassword, role: UserRole.FACULTY, isActive: true },
      { name: 'Prof. Ahmed Raza', email: 'ahmed.raza@uniserve.edu', password: hashedPassword, role: UserRole.FACULTY, isActive: true },
      // Students
      { name: 'Muhammad Farooq', email: 'muhammad.farooq@uniserve.edu', registrationId: '242751', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Urwa Imran', email: 'urwa.imran@uniserve.edu', registrationId: '242703', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Ayesha Malik', email: 'ayesha.malik@uniserve.edu', registrationId: '242500', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Bilal Hussain', email: 'bilal.hussain@uniserve.edu', registrationId: '242501', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Zainab Tariq', email: 'zainab.tariq@uniserve.edu', registrationId: '242502', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Omar Farooq', email: 'omar.farooq@uniserve.edu', registrationId: '242503', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Hina Aslam', email: 'hina.aslam@uniserve.edu', registrationId: '242504', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Kamran Yousaf', email: 'kamran.yousaf@uniserve.edu', registrationId: '242505', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Maryam Siddique', email: 'maryam.siddique@uniserve.edu', registrationId: '242506', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
    ]);
    console.log(`Created ${users.length} users`);

    // Create Facilities (20+)
    const facilities = await dataSource.manager.save(Facility, [
      // Labs
      { name: 'Computer Lab 1', type: 'Lab', building: 'Block A', roomNumber: '101', capacity: 40, amenities: 'Computers, Projector, AC', isAvailable: true },
      { name: 'Computer Lab 2', type: 'Lab', building: 'Block A', roomNumber: '102', capacity: 40, amenities: 'Computers, Projector, AC', isAvailable: true },
      { name: 'Physics Lab', type: 'Lab', building: 'Block B', roomNumber: '201', capacity: 30, amenities: 'Lab Equipment, Safety Gear', isAvailable: true },
      { name: 'Chemistry Lab', type: 'Lab', building: 'Block B', roomNumber: '202', capacity: 30, amenities: 'Lab Equipment, Safety Gear', isAvailable: true },
      { name: 'Electronics Lab', type: 'Lab', building: 'Block C', roomNumber: '301', capacity: 25, amenities: 'Workbenches, Tools, Equipment', isAvailable: true },
      // Classrooms
      { name: 'Classroom 101', type: 'Classroom', building: 'Block A', roomNumber: '110', capacity: 60, amenities: 'Whiteboard, Projector', isAvailable: true },
      { name: 'Classroom 102', type: 'Classroom', building: 'Block A', roomNumber: '111', capacity: 60, amenities: 'Whiteboard, Projector', isAvailable: true },
      { name: 'Classroom 201', type: 'Classroom', building: 'Block B', roomNumber: '210', capacity: 50, amenities: 'Whiteboard, Smart Board', isAvailable: true },
      { name: 'Classroom 202', type: 'Classroom', building: 'Block B', roomNumber: '211', capacity: 50, amenities: 'Whiteboard, Smart Board', isAvailable: true },
      { name: 'Seminar Room 1', type: 'Seminar', building: 'Block C', roomNumber: '310', capacity: 80, amenities: 'Audio System, Projector, AC', isAvailable: true },
      // Halls
      { name: 'Main Auditorium', type: 'Hall', building: 'Main Block', roomNumber: 'Ground', capacity: 500, amenities: 'Stage, Audio/Video, AC', isAvailable: true },
      { name: 'Conference Hall', type: 'Hall', building: 'Admin Block', roomNumber: '1st Floor', capacity: 150, amenities: 'Conference Table, Projector', isAvailable: true },
      { name: 'Multipurpose Hall', type: 'Hall', building: 'Block D', roomNumber: 'Ground', capacity: 300, amenities: 'Stage, Audio System', isAvailable: true },
      // Sports
      { name: 'Basketball Court', type: 'Sports', building: 'Sports Complex', roomNumber: 'Outdoor', capacity: 100, amenities: 'Court, Seating', isAvailable: true },
      { name: 'Indoor Sports Hall', type: 'Sports', building: 'Sports Complex', roomNumber: 'Indoor', capacity: 200, amenities: 'Badminton, Table Tennis', isAvailable: true },
      // Libraries
      { name: 'Main Library', type: 'Library', building: 'Library Block', roomNumber: 'All Floors', capacity: 200, amenities: 'Books, Computers, Study Areas', isAvailable: true },
      { name: 'Reference Section', type: 'Library', building: 'Library Block', roomNumber: '2nd Floor', capacity: 50, amenities: 'Reference Books, Silent Zone', isAvailable: true },
      // Meeting Rooms
      { name: 'Meeting Room A', type: 'Meeting', building: 'Admin Block', roomNumber: '201', capacity: 15, amenities: 'Conference Table, Projector', isAvailable: true },
      { name: 'Meeting Room B', type: 'Meeting', building: 'Admin Block', roomNumber: '202', capacity: 10, amenities: 'Whiteboard, Video Conf', isAvailable: true },
      { name: 'Faculty Lounge', type: 'Lounge', building: 'Block A', roomNumber: '301', capacity: 20, amenities: 'Seating, Coffee Machine', isAvailable: true },
      { name: 'Student Common Room', type: 'Common', building: 'Block C', roomNumber: 'Ground', capacity: 50, amenities: 'Seating, TV, Vending Machines', isAvailable: true },
    ]);
    console.log(`Created ${facilities.length} facilities`);

    // Create 100+ Complaints with varied statuses and dates
    const complaints: Partial<Complaint>[] = [];
    const statuses = [ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED];
    const priorities = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];
    const titles = [
      'WiFi not working in Lab',
      'Broken chair in classroom',
      'Projector malfunction',
      'AC not cooling properly',
      'Computer screen flickering',
      'Printer not responding',
      'Whiteboard markers needed',
      'Door lock broken',
      'Water cooler empty',
      'Lights not working',
    ];

    for (let i = 0; i < 120; i++) {
      const daysAgo = Math.floor(Math.random() * 90);
      complaints.push({
        title: `${titles[i % titles.length]} - Report #${i + 1}`,
        description: `Detailed description of issue #${i + 1}. This needs attention.`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        submittedById: users[6 + (i % 9)].id,
        departmentId: departments[i % departments.length].id,
        predictedDepartment: departments[i % departments.length].name,
        aiConfidence: 0.75 + Math.random() * 0.24,
        assignedToId: i % 3 === 0 ? users[1 + (i % 3)].id : null,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });
    }
    await dataSource.manager.save(Complaint, complaints);
    console.log(`Created ${complaints.length} complaints`);

    // Create some Bookings
    const bookings: Partial<Booking>[] = [];
    for (let i = 0; i < 30; i++) {
      const startDate = new Date(Date.now() + (i - 15) * 24 * 60 * 60 * 1000);
      startDate.setHours(9 + (i % 8), 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setHours(startDate.getHours() + 2);
      
      bookings.push({
        userId: users[6 + (i % 9)].id,
        facilityId: facilities[i % facilities.length].id,
        startTime: startDate,
        endTime: endDate,
        purpose: `Event/Meeting #${i + 1}`,
        status: i < 20 ? BookingStatus.APPROVED : BookingStatus.PENDING,
      });
    }
    await dataSource.manager.save(Booking, bookings);
    console.log(`Created ${bookings.length} bookings`);

    // Create Maintenance Requests
    const maintenanceRequests: Partial<MaintenanceRequest>[] = [];
    for (let i = 0; i < 25; i++) {
      const daysAgo = Math.floor(Math.random() * 60);
      maintenanceRequests.push({
        title: `Maintenance Issue #${i + 1}`,
        description: `Facility requires maintenance. Issue details #${i + 1}.`,
        status: [MaintenanceStatus.REPORTED, MaintenanceStatus.ASSIGNED, MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.COMPLETED][i % 4],
        priority: priorities[i % priorities.length],
        facilityId: facilities[i % facilities.length].id,
        requesterId: users[6 + (i % 9)].id,
        assignedToId: i % 2 === 0 ? users[3].id : null,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });
    }
    await dataSource.manager.save(MaintenanceRequest, maintenanceRequests);
    console.log(`Created ${maintenanceRequests.length} maintenance requests`);

    console.log('\n✅ Seeding completed successfully!');
    console.log('\nTest Credentials:');
    console.log('Admin: admin@uniserve.edu / password123');
    console.log('Officer: ali.khan@uniserve.edu / password123');
    console.log('Student: muhammad.farooq@uniserve.edu / password123');

    await dataSource.destroy();
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

seed();

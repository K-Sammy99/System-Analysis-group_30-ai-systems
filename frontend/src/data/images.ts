// Image register used by the site. PHOTOS is filled by tools/add_photo.py when you add a licensed
// photograph; SCREENSHOTS is written by tools/screenshots.mjs from the live demos.
// Every entry is also listed in documentation/IMAGE_SOURCES.md.

export interface Photo { file: string; small: string; avif?: string; alt: string; credit: string; source: string; url: string; licence: string }
export interface Shot { role: string; label: string; file: string; thumb: string; width: number; height: number }

// GENERATED-PHOTOS-START
export const PHOTOS: Record<string, Photo> = {};
// GENERATED-PHOTOS-END

// GENERATED-SCREENSHOTS-START
// Written by tools/screenshots.mjs on 2026-12-06: screenshots of the live demos (fictional data).
export const SCREENSHOTS: Record<string, Shot[]> = {
  "marketplace": [
    {
      "role": "customer",
      "label": "Customer",
      "file": "images/marketplace/demo-customer.webp",
      "thumb": "images/marketplace/demo-customer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "seller",
      "label": "Seller",
      "file": "images/marketplace/demo-seller.webp",
      "thumb": "images/marketplace/demo-seller-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "administrator",
      "label": "Administrator",
      "file": "images/marketplace/demo-administrator.webp",
      "thumb": "images/marketplace/demo-administrator-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "hospital": [
    {
      "role": "admin-dashboard",
      "label": "Admin dashboard",
      "file": "images/hospital/demo-admin-dashboard.webp",
      "thumb": "images/hospital/demo-admin-dashboard-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "patient",
      "label": "Patient",
      "file": "images/hospital/demo-patient.webp",
      "thumb": "images/hospital/demo-patient-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "doctor-nurse",
      "label": "Doctor / Nurse",
      "file": "images/hospital/demo-doctor-nurse.webp",
      "thumb": "images/hospital/demo-doctor-nurse-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "pharmacist",
      "label": "Pharmacist",
      "file": "images/hospital/demo-pharmacist.webp",
      "thumb": "images/hospital/demo-pharmacist-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "agriculture": [
    {
      "role": "dashboard",
      "label": "Dashboard",
      "file": "images/agriculture/demo-dashboard.webp",
      "thumb": "images/agriculture/demo-dashboard-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "farmer",
      "label": "Farmer",
      "file": "images/agriculture/demo-farmer.webp",
      "thumb": "images/agriculture/demo-farmer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "agronomist",
      "label": "Agronomist",
      "file": "images/agriculture/demo-agronomist.webp",
      "thumb": "images/agriculture/demo-agronomist-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "produce-buyer",
      "label": "Produce Buyer",
      "file": "images/agriculture/demo-produce-buyer.webp",
      "thumb": "images/agriculture/demo-produce-buyer-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "logistics": [
    {
      "role": "dispatcher",
      "label": "Dispatcher",
      "file": "images/logistics/demo-dispatcher.webp",
      "thumb": "images/logistics/demo-dispatcher-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "driver",
      "label": "Driver",
      "file": "images/logistics/demo-driver.webp",
      "thumb": "images/logistics/demo-driver-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "customer-tracking",
      "label": "Customer tracking",
      "file": "images/logistics/demo-customer-tracking.webp",
      "thumb": "images/logistics/demo-customer-tracking-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "fleet-manager",
      "label": "Fleet manager",
      "file": "images/logistics/demo-fleet-manager.webp",
      "thumb": "images/logistics/demo-fleet-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "elearning": [
    {
      "role": "student",
      "label": "Student",
      "file": "images/elearning/demo-student.webp",
      "thumb": "images/elearning/demo-student-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "lecturer",
      "label": "Lecturer",
      "file": "images/elearning/demo-lecturer.webp",
      "thumb": "images/elearning/demo-lecturer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "academic-advisor",
      "label": "Academic Advisor",
      "file": "images/elearning/demo-academic-advisor.webp",
      "thumb": "images/elearning/demo-academic-advisor-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "course-dashboard",
      "label": "Course dashboard",
      "file": "images/elearning/demo-course-dashboard.webp",
      "thumb": "images/elearning/demo-course-dashboard-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "microfinance": [
    {
      "role": "loan-applicant",
      "label": "Loan applicant",
      "file": "images/microfinance/demo-loan-applicant.webp",
      "thumb": "images/microfinance/demo-loan-applicant-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "credit-officer",
      "label": "Credit officer",
      "file": "images/microfinance/demo-credit-officer.webp",
      "thumb": "images/microfinance/demo-credit-officer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "risk-manager",
      "label": "Risk manager",
      "file": "images/microfinance/demo-risk-manager.webp",
      "thumb": "images/microfinance/demo-risk-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "restaurant": [
    {
      "role": "diner-qr-menu",
      "label": "Diner (QR menu)",
      "file": "images/restaurant/demo-diner-qr-menu.webp",
      "thumb": "images/restaurant/demo-diner-qr-menu-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "kitchen-display",
      "label": "Kitchen display",
      "file": "images/restaurant/demo-kitchen-display.webp",
      "thumb": "images/restaurant/demo-kitchen-display-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "manager",
      "label": "Manager",
      "file": "images/restaurant/demo-manager.webp",
      "thumb": "images/restaurant/demo-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "recruitment": [
    {
      "role": "job-seeker",
      "label": "Job seeker",
      "file": "images/recruitment/demo-job-seeker.webp",
      "thumb": "images/recruitment/demo-job-seeker-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "recruiter",
      "label": "Recruiter",
      "file": "images/recruitment/demo-recruiter.webp",
      "thumb": "images/recruitment/demo-recruiter-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "hr-director",
      "label": "HR director",
      "file": "images/recruitment/demo-hr-director.webp",
      "thumb": "images/recruitment/demo-hr-director-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "real-estate": [
    {
      "role": "tenant-buyer",
      "label": "Tenant / Buyer",
      "file": "images/real-estate/demo-tenant-buyer.webp",
      "thumb": "images/real-estate/demo-tenant-buyer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "landlord-agent",
      "label": "Landlord / Agent",
      "file": "images/real-estate/demo-landlord-agent.webp",
      "thumb": "images/real-estate/demo-landlord-agent-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "valuer-admin",
      "label": "Valuer / Admin",
      "file": "images/real-estate/demo-valuer-admin.webp",
      "thumb": "images/real-estate/demo-valuer-admin-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "manufacturing": [
    {
      "role": "machine-operator",
      "label": "Machine operator",
      "file": "images/manufacturing/demo-machine-operator.webp",
      "thumb": "images/manufacturing/demo-machine-operator-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "qa-inspector",
      "label": "QA inspector",
      "file": "images/manufacturing/demo-qa-inspector.webp",
      "thumb": "images/manufacturing/demo-qa-inspector-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "plant-manager",
      "label": "Plant manager",
      "file": "images/manufacturing/demo-plant-manager.webp",
      "thumb": "images/manufacturing/demo-plant-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "hotel": [
    {
      "role": "guest",
      "label": "Guest",
      "file": "images/hotel/demo-guest.webp",
      "thumb": "images/hotel/demo-guest-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "front-desk-housekeeping",
      "label": "Front desk & housekeeping",
      "file": "images/hotel/demo-front-desk-housekeeping.webp",
      "thumb": "images/hotel/demo-front-desk-housekeeping-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "revenue-manager",
      "label": "Revenue manager",
      "file": "images/hotel/demo-revenue-manager.webp",
      "thumb": "images/hotel/demo-revenue-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "energy": [
    {
      "role": "household-consumer",
      "label": "Household consumer",
      "file": "images/energy/demo-household-consumer.webp",
      "thumb": "images/energy/demo-household-consumer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "grid-engineer",
      "label": "Grid engineer",
      "file": "images/energy/demo-grid-engineer.webp",
      "thumb": "images/energy/demo-grid-engineer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "utility-admin",
      "label": "Utility admin",
      "file": "images/energy/demo-utility-admin.webp",
      "thumb": "images/energy/demo-utility-admin-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "legal": [
    {
      "role": "business-user",
      "label": "Business user",
      "file": "images/legal/demo-business-user.webp",
      "thumb": "images/legal/demo-business-user-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "lawyer-paralegal",
      "label": "Lawyer / paralegal",
      "file": "images/legal/demo-lawyer-paralegal.webp",
      "thumb": "images/legal/demo-lawyer-paralegal-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "compliance-officer",
      "label": "Compliance officer",
      "file": "images/legal/demo-compliance-officer.webp",
      "thumb": "images/legal/demo-compliance-officer-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "waste": [
    {
      "role": "citizen",
      "label": "Citizen",
      "file": "images/waste/demo-citizen.webp",
      "thumb": "images/waste/demo-citizen-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "truck-driver",
      "label": "Truck driver",
      "file": "images/waste/demo-truck-driver.webp",
      "thumb": "images/waste/demo-truck-driver-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "plant-operator-admin",
      "label": "Plant operator / admin",
      "file": "images/waste/demo-plant-operator-admin.webp",
      "thumb": "images/waste/demo-plant-operator-admin-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "insurance": [
    {
      "role": "policyholder",
      "label": "Policyholder",
      "file": "images/insurance/demo-policyholder.webp",
      "thumb": "images/insurance/demo-policyholder-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "claims-adjuster",
      "label": "Claims adjuster",
      "file": "images/insurance/demo-claims-adjuster.webp",
      "thumb": "images/insurance/demo-claims-adjuster-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "fraud-investigator",
      "label": "Fraud investigator",
      "file": "images/insurance/demo-fraud-investigator.webp",
      "thumb": "images/insurance/demo-fraud-investigator-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "events": [
    {
      "role": "attendee",
      "label": "Attendee",
      "file": "images/events/demo-attendee.webp",
      "thumb": "images/events/demo-attendee-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "event-organiser",
      "label": "Event organiser",
      "file": "images/events/demo-event-organiser.webp",
      "thumb": "images/events/demo-event-organiser-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "gate-security",
      "label": "Gate security",
      "file": "images/events/demo-gate-security.webp",
      "thumb": "images/events/demo-gate-security-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "pharmacy": [
    {
      "role": "patient",
      "label": "Patient",
      "file": "images/pharmacy/demo-patient.webp",
      "thumb": "images/pharmacy/demo-patient-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "pharmacist",
      "label": "Pharmacist",
      "file": "images/pharmacy/demo-pharmacist.webp",
      "thumb": "images/pharmacy/demo-pharmacist-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "pharmacy-admin",
      "label": "Pharmacy admin",
      "file": "images/pharmacy/demo-pharmacy-admin.webp",
      "thumb": "images/pharmacy/demo-pharmacy-admin-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "fitness": [
    {
      "role": "gym-member",
      "label": "Gym member",
      "file": "images/fitness/demo-gym-member.webp",
      "thumb": "images/fitness/demo-gym-member-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "personal-trainer",
      "label": "Personal trainer",
      "file": "images/fitness/demo-personal-trainer.webp",
      "thumb": "images/fitness/demo-personal-trainer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "gym-manager",
      "label": "Gym manager",
      "file": "images/fitness/demo-gym-manager.webp",
      "thumb": "images/fitness/demo-gym-manager-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "construction": [
    {
      "role": "site-engineer",
      "label": "Site engineer",
      "file": "images/construction/demo-site-engineer.webp",
      "thumb": "images/construction/demo-site-engineer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "safety-officer",
      "label": "Safety officer",
      "file": "images/construction/demo-safety-officer.webp",
      "thumb": "images/construction/demo-safety-officer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "procurement",
      "label": "Procurement",
      "file": "images/construction/demo-procurement.webp",
      "thumb": "images/construction/demo-procurement-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "salon": [
    {
      "role": "client",
      "label": "Client",
      "file": "images/salon/demo-client.webp",
      "thumb": "images/salon/demo-client-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "stylist-barber",
      "label": "Stylist / barber",
      "file": "images/salon/demo-stylist-barber.webp",
      "thumb": "images/salon/demo-stylist-barber-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "salon-owner",
      "label": "Salon owner",
      "file": "images/salon/demo-salon-owner.webp",
      "thumb": "images/salon/demo-salon-owner-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "agribusiness": [
    {
      "role": "smallholder-farmer",
      "label": "Smallholder farmer",
      "file": "images/agribusiness/demo-smallholder-farmer.webp",
      "thumb": "images/agribusiness/demo-smallholder-farmer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "cooperative-manager",
      "label": "Cooperative manager",
      "file": "images/agribusiness/demo-cooperative-manager.webp",
      "thumb": "images/agribusiness/demo-cooperative-manager-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "buyer-transporter",
      "label": "Buyer / transporter",
      "file": "images/agribusiness/demo-buyer-transporter.webp",
      "thumb": "images/agribusiness/demo-buyer-transporter-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ],
  "online-learning": [
    {
      "role": "student",
      "label": "Student",
      "file": "images/online-learning/demo-student.webp",
      "thumb": "images/online-learning/demo-student-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "lecturer",
      "label": "Lecturer",
      "file": "images/online-learning/demo-lecturer.webp",
      "thumb": "images/online-learning/demo-lecturer-thumb.webp",
      "width": 1200,
      "height": 720
    },
    {
      "role": "head-of-department",
      "label": "Head of Department",
      "file": "images/online-learning/demo-head-of-department.webp",
      "thumb": "images/online-learning/demo-head-of-department-thumb.webp",
      "width": 1200,
      "height": 720
    }
  ]
};
// GENERATED-SCREENSHOTS-END

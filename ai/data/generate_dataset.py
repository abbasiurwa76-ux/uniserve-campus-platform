"""
Generate synthetic complaint dataset for UniServe AI training.
Self-created dataset with realistic Pakistani university phrasing.
"""

import pandas as pd
import random

# Department categories
DEPARTMENTS = {
    'IT Department': [
        # WiFi/Network issues
        "WiFi not working in computer lab",
        "Internet connection is very slow in library",
        "Cannot connect to campus network",
        "WiFi keeps disconnecting in block A",
        "Network is down in hostel",
        "Lab computers cannot access internet",
        "Campus portal is not loading",
        "VPN connection failing repeatedly",
        
        # Computer/Lab issues
        "Computer screen is blank in lab 101",
        "Keyboard not working properly",
        "Mouse is not responding",
        "Projector not turning on",
        "Computer won't boot up",
        "Software not installed on lab PC",
        "Printer is out of order",
        "Scanner machine is broken",
        
        # Software/System issues
        "LMS portal showing error",
        "Cannot login to student portal",
        "Email account is locked",
        "Password reset not working",
        "Student ID card system down",
        "Attendance system not working",
        "Cannot download transcript online",
        "Portal showing wrong information",
    ],
    
    'Maintenance': [
        # Furniture issues
        "Broken chair in classroom 205",
        "Table leg is loose and unstable",
        "Bench is damaged need repair",
        "Door handle broken in restroom",
        "Window pane is cracked",
        "Ceiling fan making loud noise",
        "Broken tiles in corridor",
        "Loose electrical socket in room",
        
        # Cleanliness issues
        "Washroom is very dirty",
        "Dustbin is overflowing in canteen",
        "Floor needs cleaning urgently",
        "Walls need painting badly",
        "Water leakage from ceiling",
        "Drainage system clogged",
        "Grass needs cutting in lawn",
        "Parking area needs repair",
        
        # Building issues
        "AC not working in seminar hall",
        "Heater is broken in winter",
        "Lights not working in corridor",
        "Water cooler out of order",
        "Lift is not functioning properly",
        "Fire extinguisher needs refilling",
        "Emergency exit door stuck",
        "Roof leaking during rain",
    ],
    
    'Administration': [
        # Documentation issues
        "Need original degree urgently",
        "Transcript request taking too long",
        "Fee challan not generated",
        "Enrollment letter required",
        "Scholarship application pending",
        "Transfer certificate needed",
        "Bonafide certificate missing",
        "Character certificate delayed",
        
        # Registration/Records
        "Course registration problem",
        "Marks not updated in system",
        "Attendance showing incorrect",
        "Grade sheet has mistakes",
        "ID card not issued yet",
        "Library card expired",
        "Name spelling wrong in records",
        "Contact number needs update",
        
        # Policy/Process
        "Exam schedule conflict issue",
        "Fee payment deadline passed",
        "Late fee fine is excessive",
        "Exam hall allotment unclear",
        "Result declaration delayed",
        "Enrollment status showing wrong",
        "Degree verification problem",
        "Migration process unclear",
    ],
    
    'Transport': [
        # Bus/Van issues
        "University van always late",
        "Bus route not covering my area",
        "Van driver drives rashly",
        "Need new bus stop near hostel",
        "Van seat is broken",
        "AC not working in university bus",
        "Van schedule needs revision",
        "Bus conductor behavior bad",
        
        # Parking issues
        "Parking space not sufficient",
        "Parking gate remains closed",
        "Need reserved parking for faculty",
        "Bike parking area too far",
        "Car parking fee is high",
        "Parking lot has no security",
        "Need covered parking facility",
        "Parking lights not working",
    ],
    
    'Security': [
        # Safety concerns
        "Gate security checking everyone",
        "Outsiders entering campus freely",
        "Need CCTV in parking area",
        "Lost wallet in cafeteria",
        "Bike stolen from parking",
        "Suspicious person in campus",
        "Entry gate unmanned at night",
        "Security guard behavior rude",
        
        # Access issues
        "ID card scanner not working",
        "Cannot enter library without card",
        "Main gate closed too early",
        "Side gate should remain open",
        "Guest entry process too slow",
        "Vehicle pass not issued",
        "Hostel gate locks too early",
        "Security not allowing entry",
    ],
}

# Priority keywords
URGENT_WORDS = ['urgent', 'emergency', 'asap', 'immediately', 'critical', 'dangerous']
HIGH_WORDS = ['important', 'serious', 'major', 'significant', 'broken', 'not working']
MEDIUM_WORDS = ['please', 'need', 'required', 'help', 'issue']
LOW_WORDS = ['minor', 'small', 'could', 'would', 'sometime']

def generate_description(title, priority):
    """Generate realistic description based on title and priority."""
    base_descriptions = [
        f"The issue is that {title.lower()}. Please look into this matter.",
        f"I am facing problem with {title.lower()}. Kindly resolve it soon.",
        f"There is an issue: {title.lower()}. Need assistance.",
        f"{title}. This is causing problems for students.",
        f"Reporting that {title.lower()}. Please take action.",
    ]
    
    desc = random.choice(base_descriptions)
    
    # Add priority-specific phrases
    if priority == 'URGENT':
        urgency = random.choice([
            " This is very urgent!",
            " Need immediate attention.",
            " This is critical issue.",
            " Please resolve ASAP.",
        ])
        desc += urgency
    elif priority == 'HIGH':
        urgency = random.choice([
            " This is important.",
            " Many students affected.",
            " Needs quick resolution.",
        ])
        desc += urgency
    
    # Add Pakistani English flavor
    local_phrases = [
        " Kindly do the needful.",
        " Hope for quick action.",
        " Please cooperate.",
        " Waiting for your response.",
    ]
    if random.random() > 0.5:
        desc += random.choice(local_phrases)
    
    # Occasionally add typos/informal text
    if random.random() > 0.7:
        informal = [
            " plz help",
            " its urgent",
            " v need this",
            " pls fix",
        ]
        desc += random.choice(informal)
    
    return desc

def assign_priority(title):
    """Assign priority based on keywords in title."""
    title_lower = title.lower()
    
    if any(word in title_lower for word in URGENT_WORDS):
        return 'URGENT'
    elif any(word in title_lower for word in HIGH_WORDS):
        return 'HIGH'
    elif any(word in title_lower for word in LOW_WORDS):
        return 'LOW'
    else:
        return random.choices(['MEDIUM', 'HIGH', 'LOW'], weights=[0.6, 0.3, 0.1])[0]

def generate_dataset(total_samples=500):
    """Generate balanced dataset across all departments."""
    data = []
    samples_per_dept = total_samples // len(DEPARTMENTS)
    
    for dept, templates in DEPARTMENTS.items():
        dept_samples = 0
        
        while dept_samples < samples_per_dept:
            # Pick a random template
            title = random.choice(templates)
            
            # Add variations
            if random.random() > 0.5:
                variations = [
                    f"{title} since yesterday",
                    f"{title} again",
                    f"Complaint: {title}",
                    f"{title} in my class",
                    title.replace("is", "was"),
                ]
                title = random.choice(variations)
            
            priority = assign_priority(title)
            description = generate_description(title, priority)
            
            data.append({
                'title': title,
                'description': description,
                'department': dept,
                'priority': priority
            })
            
            dept_samples += 1
        
        # Add extra samples with variations to reach 500+
        for _ in range(10):
            title = random.choice(templates)
            priority = assign_priority(title)
            description = generate_description(title, priority)
            data.append({
                'title': title,
                'description': description,
                'department': dept,
                'priority': priority
            })
    
    df = pd.DataFrame(data)
    return df

if __name__ == "__main__":
    print("Generating UniServe complaints dataset...")
    df = generate_dataset(500)
    
    # Shuffle the dataset
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    
    # Save to CSV
    df.to_csv('complaints.csv', index=False)
    
    print(f"\n✅ Dataset generated: {len(df)} complaints")
    print(f"\nDistribution by Department:")
    print(df['department'].value_counts())
    print(f"\nDistribution by Priority:")
    print(df['priority'].value_counts())
    
    print(f"\nSample complaints:")
    print(df.head(10).to_string())
    
    print("\n📝 NOTE: This is a self-created synthetic dataset for academic purposes.")

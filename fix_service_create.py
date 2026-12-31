with open('C:/Users/HomePC/Documents/Default Project/mobile-app/src/app/service-create.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the line with cash-outline
for i, line in enumerate(lines):
    if 'cash-outline' in line:
        print(f"Found at line {i+1}: {repr(line)}")

# Show 15 lines around it with exact repr
for i in range(242, 258):
    print(f"{i+1}: {repr(lines[i])}")

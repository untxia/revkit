import re
# nom affiché : alias de début de titre
MARQUES={m:[m] for m in '''Abarth|Alfa Romeo|Alpine|Aston Martin|Audi|Bentley|BMW|BYD|Cadillac|Chevrolet|Chrysler|Citroën|Cupra|Dacia|Daewoo|Daihatsu|Dodge|DS|Ferrari|Fiat|Ford|Genesis|Honda|Hyundai|Infiniti|Isuzu|Jaguar|Jeep|Kia|Lada|Lamborghini|Lancia|Land Rover|Leapmotor|Lexus|Lotus|Lynk & Co|Maserati|Maybach|Mazda|McLaren|MG|Mini|Mitsubishi|Morgan|Nissan|Opel|Peugeot|PGO|Polestar|Porsche|Renault|Rolls-Royce|Rover|Saab|Seat|Škoda|Smart|SsangYong|Subaru|Suzuki|Tesla|Toyota|Volkswagen|Volvo|Xpeng|Aixam|Ligier|Microcar|Hummer|Bugatti|KGM|Omoda|Jaecoo|Ineos'''.split('|')}
MARQUES['Mercedes-Benz']=['Mercedes-Benz','Mercedes-AMG','Mercedes']
MARQUES['Land Rover']+=['Range Rover']
MARQUES['Škoda']+=['Skoda']
MARQUES['Mini']+=['MINI']
AL=sorted(((a.lower(),m) for m,l in MARQUES.items() for a in l),key=lambda x:-len(x[0]))
def marque(t):
    for a,m in AL:
        if t.lower().startswith(a+' ') : return m,(t if a=='range rover' else t[len(a)+1:])
    return None,None

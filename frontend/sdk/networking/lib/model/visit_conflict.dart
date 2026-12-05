class VisitConflict {
  final DateTime visitDate;
  final DateTime from;
  final DateTime to;
  final List<Technician> technicians;

  const VisitConflict({
    required this.visitDate,
    required this.from,
    required this.to,
    required this.technicians,
  });

  factory VisitConflict.fromJson(Map<String, dynamic> json) {
    return VisitConflict(
      visitDate: DateTime.parse(json['visitDate'] as String),
      from: DateTime.parse(json['from'] as String),
      to: DateTime.parse(json['to'] as String),
      technicians: (json['technicians'] as List<dynamic>).map((e) => Technician.fromJson(e as Map<String, dynamic>)).toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'visitDate': visitDate.toIso8601String(),
      'from': from.toIso8601String(),
      'to': to.toIso8601String(),
      'technicians': technicians.map((e) => e.toJson()).toList(),
    };
  }
}

class Technician {
  final String id;
  final String name;

  const Technician({
    required this.id,
    required this.name,
  });

  factory Technician.fromJson(Map<String, dynamic> json) {
    return Technician(
      id: json['id'] as String,
      name: json['name'] as String,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
    };
  }
}

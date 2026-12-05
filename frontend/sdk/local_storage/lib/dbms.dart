import 'package:sqflite/sqflite.dart';

export 'package:sqflite/sqflite.dart';

class DBMS {
  DBMS._internal();

  static final DBMS _storage = DBMS._internal();

  static DBMS get instance => _storage;

  factory DBMS() {
    return _storage;
  }

  late Database db;

  Future open({
    required String path,
    required int version,
    required List<String> onCreateTasks,
    List<String> onConfigureTasks = const [],
    List<String> onOpenTasks = const [],
  }) async {
    db = await openDatabase(
      path,
      version: version,
      onCreate: (Database db, int version) async {
        for (var task in onCreateTasks) {
          await db.execute(task);
        }
      },
      onConfigure: (Database db) async {
        for (var task in onConfigureTasks) {
          await db.execute(task);
        }
      },
      onOpen: (Database db) async {
        for (var task in onOpenTasks) {
          await db.execute(task);
        }
      },
    );
  }

  Future<int> insert({
    required String table,
    required Map<String, dynamic> values,
    ConflictAlgorithm? conflictAlgorithm,
  }) async {
    int id = await db.insert(
      table,
      values,
      conflictAlgorithm: conflictAlgorithm,
    );
    return id;
  }

  Future<List<Map<String, dynamic>>?> get({
    required String table,
    List<String>? columns,
    String? where,
    List<Object>? whereArgs,
  }) async {
    List<Map<String, dynamic>> maps = await db.query(
      table,
      columns: columns,
      where: where,
      whereArgs: whereArgs,
    );
    if (maps.isNotEmpty) {
      return maps;
    }
    return null;
  }

  Future<int> delete({
    required String table,
    required String where,
    required List<Object> whereArgs,
  }) async {
    return await db.delete(
      table,
      where: where,
      whereArgs: whereArgs,
    );
  }

  Future<int> update({
    required Map<String, dynamic> values,
    required String table,
    required String where,
    required List<Object> whereArgs,
  }) async {
    return await db.update(
      table,
      values,
      where: where,
      whereArgs: whereArgs,
    );
  }

  Future close() async => db.close();
}

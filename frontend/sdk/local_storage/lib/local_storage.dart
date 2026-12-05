library;

import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Storage {
  late SharedPreferences _sharedPreferences;
  static const FlutterSecureStorage _secureStorage = FlutterSecureStorage();

  Future<void> init() async {
    _sharedPreferences = await SharedPreferences.getInstance();
  }

  String? getString(String key) {
    return _sharedPreferences.getString(key);
  }

  List<String>? getStringList(String key) {
    return _sharedPreferences.getStringList(key);
  }

  Future<void> setString(String key, String value) {
    return _sharedPreferences.setString(key, value);
  }

  Future<void> setStringList(String key, List<String> value) {
    return _sharedPreferences.setStringList(key, value);
  }

  bool? getBool(String key) {
    return _sharedPreferences.getBool(key);
  }

  Future<void> setBool(String key, bool value) {
    return _sharedPreferences.setBool(key, value);
  }

  double? getDouble(String key) {
    return _sharedPreferences.getDouble(key);
  }

  void setDouble(String key, double value) {
    _sharedPreferences.setDouble(key, value);
  }

  int? getInt(String key) {
    return _sharedPreferences.getInt(key);
  }

  void setInt(String key, int value) {
    _sharedPreferences.setInt(key, value);
  }

  Object? get(String key) {
    return _sharedPreferences.get(key);
  }

  Set<String>? getKeys(String key) {
    return _sharedPreferences.getKeys();
  }

  Future<void> setJsonAsMap(String key, Map<String, dynamic> value) async {
    final jsonString = json.encode(value);
    await _sharedPreferences.setString(key, jsonString);
  }

  Map<String, dynamic>? getJsonAsMap(String key) {
    final jsonString = _sharedPreferences.getString(key);
    if (jsonString != null) {
      final jsonMap = json.decode(jsonString);
      if (jsonMap is Map<String, dynamic>) {
        return jsonMap;
      }
    }
    return null;
  }

  Future<void> delete(String key) async {
    await _sharedPreferences.remove(key);
  }

  Future<String?> getSString(String key) async {
    return await _secureStorage.read(key: key);
  }

  Future<void> setSString(String key, String value) async {
    await _secureStorage.write(key: key, value: value);
  }

  Future<Map<String, String>> get allSValues async => await _secureStorage.readAll();

  Future<void> deleteSString(String key) async {
    await _secureStorage.delete(key: key);
  }

  Future<void> deleteAllSString() async {
    await _secureStorage.deleteAll();
  }

  bool containKey(String key) {
    return _sharedPreferences.containsKey(key);
  }

  Future<bool> containSKey(String key) async {
    return await _secureStorage.containsKey(key: key);
  }

  Future<void> clearAllData() async {
    await _secureStorage.deleteAll();
    await _sharedPreferences.clear();
  }
}
